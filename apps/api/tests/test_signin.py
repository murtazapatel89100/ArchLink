import secrets
import time
from collections.abc import Callable
from typing import Any
from urllib.parse import parse_qs, urlsplit

import httpx
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient

from app.services.identity import pkce_challenge
from tests.conftest import ADMIN, bearer

LOOPBACK = "http://127.0.0.1:49152/callback"


def pkce() -> tuple[str, str]:
    verifier = secrets.token_urlsafe(48)
    return verifier, pkce_challenge(verifier)


def start(client: TestClient, redirect_uri: str = LOOPBACK, **extra: str) -> tuple[str, Any]:
    verifier, challenge = pkce()
    params = {
        "redirect_uri": redirect_uri,
        "code_challenge": challenge,
        "state": "client-state",
        **extra,
    }
    return verifier, client.get("/api/v1/auth/google/start", params=params)


def dev_login(client: TestClient, email: str = "dev@example.com") -> tuple[str, str]:
    """Run the dev flow up to the one-time code. Returns (verifier, code)."""
    verifier, r = start(client, provider="dev")
    assert r.status_code == 302
    state = parse_qs(urlsplit(r.headers["location"]).query)["state"][0]
    assert client.get("/api/v1/auth/dev", params={"state": state}).status_code == 200
    r = client.post("/api/v1/auth/dev", data={"state": state, "email": email, "name": "Dev"})
    assert r.status_code == 302, r.text
    query = parse_qs(urlsplit(r.headers["location"]).query)
    assert query["state"] == ["client-state"]
    return verifier, query["code"][0]


def exchange(client: TestClient, code: str, verifier: str) -> Any:
    return client.post(
        "/api/v1/auth/token",
        json={"code": code, "code_verifier": verifier, "client_name": "pytest"},
    )


@pytest.fixture
def dev_client(make_client: Callable[..., TestClient]) -> TestClient:
    return make_client(auth_dev_login=True, admin_emails=["boss@example.com"])


def test_dev_flow_issues_a_session(dev_client: TestClient) -> None:
    verifier, code = dev_login(dev_client)
    r = exchange(dev_client, code, verifier)
    assert r.status_code == 200
    body = r.json()
    assert body["token"].startswith("als_")
    assert body["user"]["email"] == "dev@example.com"
    me = dev_client.get("/api/v1/auth/me", headers=bearer(body["token"])).json()
    assert (me["kind"], me["is_admin"], me["user"]["role"]) == ("session", False, "member")
    assert me["features"]["dev_login"] is True


def test_admin_emails_get_the_admin_role(dev_client: TestClient) -> None:
    verifier, code = dev_login(dev_client, "boss@example.com")
    token = exchange(dev_client, code, verifier).json()["token"]
    assert dev_client.get("/api/v1/auth/me", headers=bearer(token)).json()["is_admin"] is True


def test_codes_are_single_use_and_pkce_checked(dev_client: TestClient) -> None:
    verifier, code = dev_login(dev_client)
    wrong = exchange(dev_client, code, secrets.token_urlsafe(48))
    assert (wrong.status_code, wrong.json()["code"]) == (400, "invalid_grant")
    assert exchange(dev_client, code, verifier).status_code == 200
    assert exchange(dev_client, code, verifier).status_code == 400  # replay


def test_codes_expire(dev_client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    from app.services import signin

    verifier, code = dev_login(dev_client)
    real_now = signin.utcnow
    monkeypatch.setattr(signin, "utcnow", lambda: real_now() + signin.CODE_TTL * 2)
    assert exchange(dev_client, code, verifier).status_code == 400


def test_oob_shows_the_code(dev_client: TestClient) -> None:
    verifier, r = start(dev_client, redirect_uri="oob", provider="dev")
    state = parse_qs(urlsplit(r.headers["location"]).query)["state"][0]
    page = dev_client.post("/api/v1/auth/dev", data={"state": state, "email": "a@b.com"})
    assert page.status_code == 200
    code = page.text.split("<code>")[1].split("</code>")[0]
    assert exchange(dev_client, code, verifier).status_code == 200


@pytest.mark.parametrize(
    "uri",
    ["https://evil.example/cb", "http://127.0.0.1.evil.com/cb", "http://user:pw@127.0.0.1/cb"],
)
def test_redirect_uri_allowlist(dev_client: TestClient, uri: str) -> None:
    _, r = start(dev_client, redirect_uri=uri, provider="dev")
    assert (r.status_code, r.json()["code"]) == (400, "invalid_redirect_uri")


def test_configured_redirect_uri_is_allowed(make_client: Callable[..., TestClient]) -> None:
    c = make_client(
        auth_dev_login=True, auth_redirect_uris=["https://app.example.com/auth/callback"]
    )
    _, r = start(c, redirect_uri="https://app.example.com/auth/callback", provider="dev")
    assert r.status_code == 302


def test_bad_challenge_and_unknown_state(dev_client: TestClient) -> None:
    r = dev_client.get(
        "/api/v1/auth/google/start",
        params={"redirect_uri": LOOPBACK, "code_challenge": "short", "provider": "dev"},
    )
    assert r.status_code == 400
    _, r = start(dev_client, provider="dev", code_challenge_method="plain")
    assert r.status_code == 400
    assert dev_client.get("/api/v1/auth/dev", params={"state": "nope"}).status_code == 400


def test_sign_in_disabled_by_default(client: TestClient) -> None:
    _, r = start(client)
    assert (r.status_code, r.json()["code"]) == (404, "google_auth_disabled")
    assert client.get("/api/v1/auth/dev", params={"state": "x"}).status_code == 404


def test_dev_login_refused_in_production(make_client: Callable[..., TestClient]) -> None:
    c = make_client(auth_dev_login=True, environment="production", cors_origins=["https://a.com"])
    _, r = start(c, provider="dev")
    assert r.status_code == 404


def test_allowlist_applies_to_dev_login(make_client: Callable[..., TestClient]) -> None:
    c = make_client(auth_dev_login=True, auth_allowed_domains=["corp.example"])
    _, r = start(c, provider="dev")
    state = parse_qs(urlsplit(r.headers["location"]).query)["state"][0]
    r = c.post("/api/v1/auth/dev", data={"state": state, "email": "x@other.example"})
    assert parse_qs(urlsplit(r.headers["location"]).query)["error"] == ["email_not_allowed"]


def test_logout_revokes_the_session(dev_client: TestClient) -> None:
    verifier, code = dev_login(dev_client)
    token = exchange(dev_client, code, verifier).json()["token"]
    assert dev_client.post("/api/v1/auth/logout", headers=bearer(token)).status_code == 204
    assert dev_client.get("/api/v1/auth/me", headers=bearer(token)).status_code == 401
    assert dev_client.post("/api/v1/auth/logout", headers=ADMIN).status_code == 400


def test_sessions_can_manage_their_own_tokens(dev_client: TestClient) -> None:
    verifier, code = dev_login(dev_client)
    token = exchange(dev_client, code, verifier).json()["token"]
    assert (
        dev_client.post("/api/v1/tokens", json={"name": "cli"}, headers=bearer(token)).status_code
        == 201
    )


def test_admin_users_endpoints(dev_client: TestClient) -> None:
    verifier, code = dev_login(dev_client, "member@example.com")
    member_token = exchange(dev_client, code, verifier).json()["token"]
    dev_client.post("/api/v1/links", json={"url": "https://a.com"}, headers=bearer(member_token))
    users = dev_client.get("/api/v1/users", headers=ADMIN).json()
    assert [(u["email"], u["links_count"]) for u in users] == [("member@example.com", 1)]
    assert dev_client.get("/api/v1/users", headers=bearer(member_token)).status_code == 403

    user_id = users[0]["id"]
    assert dev_client.post(f"/api/v1/users/{user_id}/disable", headers=ADMIN).status_code == 204
    assert dev_client.get("/api/v1/auth/me", headers=bearer(member_token)).status_code == 401
    verifier, r = start(dev_client, provider="dev")
    state = parse_qs(urlsplit(r.headers["location"]).query)["state"][0]
    r = dev_client.post("/api/v1/auth/dev", data={"state": state, "email": "member@example.com"})
    assert parse_qs(urlsplit(r.headers["location"]).query)["error"] == ["forbidden"]

    assert dev_client.post(f"/api/v1/users/{user_id}/enable", headers=ADMIN).status_code == 204
    assert dev_client.post("/api/v1/users/missing/disable", headers=ADMIN).status_code == 404


def test_admins_cannot_disable_themselves(dev_client: TestClient) -> None:
    verifier, code = dev_login(dev_client, "boss@example.com")
    token = exchange(dev_client, code, verifier).json()["token"]
    me = dev_client.get("/api/v1/auth/me", headers=bearer(token)).json()["user"]["id"]
    assert dev_client.post(f"/api/v1/users/{me}/disable", headers=bearer(token)).status_code == 400


# --- Google -------------------------------------------------------------------------------------

CLIENT_ID = "test-client.apps.googleusercontent.com"
KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)


class FakeKeys:
    def get_signing_key_from_jwt(self, token: str) -> Any:
        return type("Key", (), {"key": KEY.public_key()})()


def id_token(nonce: str, claims: dict[str, Any]) -> str:
    now = int(time.time())
    payload = {
        "iss": "https://accounts.google.com",
        "aud": CLIENT_ID,
        "sub": "google-123",
        "email": "Person@Example.com",
        "email_verified": True,
        "name": "Person",
        "picture": "https://example.com/p.png",
        "iat": now,
        "exp": now + 300,
        "nonce": nonce,
    }
    payload.update(claims)
    return jwt.encode(payload, KEY, algorithm="RS256")


@pytest.fixture
def google(make_client: Callable[..., TestClient]) -> Callable[..., TestClient]:
    def factory(token_claims: dict[str, Any] | None = None, token_status: int = 200) -> TestClient:
        c = make_client(
            google_client_id=CLIENT_ID,
            google_client_secret="secret",
            auth_allowed_emails=["person@example.com"],
        )
        nonces: dict[str, str] = {}

        def handler(request: httpx.Request) -> httpx.Response:
            if token_status != 200:
                return httpx.Response(token_status, json={"error": "invalid_grant"})
            return httpx.Response(
                200, json={"id_token": id_token(nonces["nonce"], token_claims or {})}
            )

        c.app.state.http = httpx.Client(transport=httpx.MockTransport(handler))  # type: ignore[attr-defined]
        c.app.state.google_keys = FakeKeys()  # type: ignore[attr-defined]
        c.nonces = nonces  # type: ignore[attr-defined]
        return c

    return factory


def google_flow(c: TestClient) -> tuple[str, Any]:
    verifier, r = start(c)
    assert r.status_code == 302
    query = parse_qs(urlsplit(r.headers["location"]).query)
    assert query["client_id"] == [CLIENT_ID]
    assert query["redirect_uri"] == ["https://go.example.test/api/v1/auth/google/callback"]
    c.nonces["nonce"] = query["nonce"][0]  # type: ignore[attr-defined]
    return verifier, c.get(
        "/api/v1/auth/google/callback", params={"state": query["state"][0], "code": "g-code"}
    )


def test_google_flow(google: Callable[..., TestClient]) -> None:
    c = google()
    verifier, r = google_flow(c)
    assert r.status_code == 302
    code = parse_qs(urlsplit(r.headers["location"]).query)["code"][0]
    body = exchange(c, code, verifier).json()
    assert body["user"]["email"] == "person@example.com"
    assert body["user"]["avatar_url"] == "https://example.com/p.png"


def test_public_signup_allows_any_verified_email(google: Callable[..., TestClient]) -> None:
    c = google({"email": "stranger@elsewhere.example"})
    c.app.state.settings.auth_allow_any_email = True  # type: ignore[attr-defined]
    _, r = google_flow(c)
    assert "code=" in r.headers["location"]
    # Unverified addresses are still refused.
    c = google({"email": "stranger@elsewhere.example", "email_verified": False})
    c.app.state.settings.auth_allow_any_email = True  # type: ignore[attr-defined]
    _, r = google_flow(c)
    assert parse_qs(urlsplit(r.headers["location"]).query)["error"] == ["email_not_allowed"]


def test_google_rejects_unverified_and_disallowed(google: Callable[..., TestClient]) -> None:
    for claims, error in [
        ({"email_verified": False}, "email_not_allowed"),
        ({"email": "other@example.com"}, "email_not_allowed"),
        ({"aud": "someone-else"}, "invalid_grant"),
    ]:
        _, r = google_flow(google(claims))
        assert parse_qs(urlsplit(r.headers["location"]).query)["error"] == [error], claims


def test_google_nonce_mismatch(google: Callable[..., TestClient]) -> None:
    _, r = google_flow(google({"nonce": "tampered"}))
    assert parse_qs(urlsplit(r.headers["location"]).query)["error"] == ["invalid_grant"]


def test_google_outage(google: Callable[..., TestClient]) -> None:
    _, r = google_flow(google(token_status=500))
    assert (r.status_code, r.json()["code"]) == (502, "google_unavailable")


def test_google_user_cancelled(google: Callable[..., TestClient]) -> None:
    c = google()
    _, r = start(c)
    state = parse_qs(urlsplit(r.headers["location"]).query)["state"][0]
    r = c.get("/api/v1/auth/google/callback", params={"state": state, "error": "access_denied"})
    assert parse_qs(urlsplit(r.headers["location"]).query)["error"] == ["access_denied"]
