from datetime import timedelta

from fastapi.testclient import TestClient

from tests.conftest import ADMIN, bearer


def test_missing_and_bad_credentials(client: TestClient) -> None:
    r = client.get("/api/v1/links")
    assert (r.status_code, r.json()["code"]) == (401, "unauthorized")
    assert r.headers["www-authenticate"] == "Bearer"
    assert client.get("/api/v1/links", headers={"X-API-Key": "wrong-key"}).status_code == 401
    assert client.get("/api/v1/links", headers=bearer("alk_doesnotexist")).status_code == 401


def test_bearer_admin_key(client: TestClient) -> None:
    from tests.conftest import ADMIN_KEY

    assert client.get("/api/v1/links", headers=bearer(ADMIN_KEY)).status_code == 200


def test_me_for_admin_key(client: TestClient) -> None:
    body = client.get("/api/v1/auth/me", headers=ADMIN).json()
    assert body["kind"] == "admin_key"
    assert body["is_admin"] is True
    assert body["user"] is None
    assert body["features"] == {
        "tokens": True,
        "google": False,
        "guest_links": True,
        "dev_login": False,
        "public_base_url": "https://go.example.test",
    }


def test_features_are_public(client: TestClient) -> None:
    assert client.get("/api/v1/auth/features").json()["guest_links"] is True


def test_token_scopes_enforced(client: TestClient, make_token) -> None:  # type: ignore[no-untyped-def]
    read_only = make_token(scopes="links:read")
    assert client.get("/api/v1/links", headers=bearer(read_only)).status_code == 200
    r = client.post("/api/v1/links", json={"url": "https://a.com"}, headers=bearer(read_only))
    assert (r.status_code, r.json()["code"]) == (403, "forbidden")


def test_expired_and_revoked_tokens(client: TestClient, make_token) -> None:  # type: ignore[no-untyped-def]
    expired = make_token(expires_in=timedelta(seconds=-1))
    revoked = make_token(revoked=True)
    assert (
        client.get("/api/v1/links", headers=bearer(expired)).json()["detail"]
        == "Credential has expired"
    )
    assert client.get("/api/v1/links", headers=bearer(revoked)).status_code == 401


def test_tokens_disabled_rejects_api_tokens(make_client, session) -> None:  # type: ignore[no-untyped-def]
    from app.models import ApiToken
    from app.services.tokens import mint

    c = make_client(tokens_enabled=False)
    secret, prefix, digest = mint("api")
    from sqlmodel import Session

    with Session(c.app.state.engine) as s:
        s.add(ApiToken(kind="api", name="x", prefix=prefix, token_hash=digest, scopes="links:read"))
        s.commit()
    assert c.get("/api/v1/links", headers=bearer(secret)).status_code == 401
    assert c.get("/api/v1/tokens", headers=ADMIN).status_code == 404


def test_disabled_user_is_rejected(client: TestClient, make_user, make_token, session) -> None:  # type: ignore[no-untyped-def]
    from app.db import utcnow

    user = make_user()
    token = make_token(user=user, kind="session")
    assert (
        client.get("/api/v1/auth/me", headers=bearer(token)).json()["user"]["email"] == user.email
    )
    user.disabled_at = utcnow()
    session.add(user)
    session.commit()
    assert (
        client.get("/api/v1/auth/me", headers=bearer(token)).json()["detail"]
        == "Account is disabled"
    )


def test_last_used_is_recorded(client: TestClient, make_token, session) -> None:  # type: ignore[no-untyped-def]
    from sqlmodel import select

    from app.models import ApiToken

    token = make_token()
    client.get("/api/v1/links", headers=bearer(token))
    assert session.exec(select(ApiToken)).one().last_used_at is not None
