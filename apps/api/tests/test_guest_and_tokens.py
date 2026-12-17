from datetime import timedelta

from fastapi.testclient import TestClient

from app.db import utcnow
from tests.conftest import ADMIN, bearer


def test_guest_link_lifecycle(client: TestClient) -> None:
    r = client.post("/api/v1/links/guest", json={"url": "https://example.com/x"})
    assert r.status_code == 201
    body = r.json()
    assert len(body["code"]) == 7
    expires = body["expires_at"]
    assert expires > (utcnow() + timedelta(days=6, hours=23)).isoformat()
    assert client.get(f"/{body['code']}").status_code == 307
    # No stats for guests: the guest link has no owner and only admins can see it.
    assert client.get(f"/api/v1/links/{body['code']}/stats").status_code == 401
    assert client.get(f"/api/v1/links/{body['code']}", headers=ADMIN).json()["is_guest"] is True


def test_guest_rejects_aliases_and_bad_urls(client: TestClient) -> None:
    assert (
        client.post("/api/v1/links/guest", json={"url": "javascript:alert(1)"}).status_code == 422
    )
    r = client.post("/api/v1/links/guest", json={"url": "https://a.com", "alias": "mine"})
    assert r.status_code == 201  # extra fields are ignored
    assert r.json()["code"] != "mine"


def test_guest_rate_limit_and_disable(make_client) -> None:  # type: ignore[no-untyped-def]
    c = make_client(rate_limit_guest="1/minute")
    assert c.post("/api/v1/links/guest", json={"url": "https://a.com"}).status_code == 201
    assert c.post("/api/v1/links/guest", json={"url": "https://a.com"}).status_code == 429
    off = make_client(guest_links_enabled=False)
    r = off.post("/api/v1/links/guest", json={"url": "https://a.com"})
    assert (r.status_code, r.json()["code"]) == (404, "guest_links_disabled")


def test_token_lifecycle(client: TestClient) -> None:
    r = client.post("/api/v1/tokens", json={"name": "ci", "scopes": ["links:read"]}, headers=ADMIN)
    assert r.status_code == 201
    created = r.json()
    secret = created["token"]
    assert secret.startswith("alk_")
    assert len(secret) == 36
    assert created["prefix"] == secret[:10]
    assert created["owner"] is None

    listed = client.get("/api/v1/tokens", headers=ADMIN).json()
    assert [t["id"] for t in listed] == [created["id"]]
    assert "token" not in listed[0]

    assert client.get("/api/v1/links", headers=bearer(secret)).status_code == 200
    assert client.delete(f"/api/v1/tokens/{created['id']}", headers=ADMIN).status_code == 204
    assert client.get("/api/v1/links", headers=bearer(secret)).status_code == 401
    assert client.get("/api/v1/tokens", headers=ADMIN).json()[0]["revoked"] is True


def test_tokens_cannot_manage_tokens(client: TestClient, make_token) -> None:  # type: ignore[no-untyped-def]
    token = make_token()
    r = client.post("/api/v1/tokens", json={"name": "x"}, headers=bearer(token))
    assert (r.status_code, r.json()["code"]) == (403, "forbidden")


def test_members_manage_only_their_tokens(client: TestClient, make_user, make_token) -> None:  # type: ignore[no-untyped-def]
    alice, bob = make_user(), make_user()
    a, b = make_token(user=alice, kind="session"), make_token(user=bob, kind="session")
    created = client.post("/api/v1/tokens", json={"name": "alice-cli"}, headers=bearer(a)).json()
    assert created["owner"]["email"] == alice.email
    assert sorted(created["scopes"]) == ["links:read", "links:write", "stats:read"]
    assert client.get("/api/v1/tokens", headers=bearer(b)).json() == []
    assert client.delete(f"/api/v1/tokens/{created['id']}", headers=bearer(b)).status_code == 404
    assert client.delete("/api/v1/tokens/does-not-exist", headers=bearer(a)).status_code == 404


def test_token_validation(client: TestClient) -> None:
    past = (utcnow() - timedelta(days=1)).isoformat()
    assert (
        client.post(
            "/api/v1/tokens", json={"name": "x", "expires_at": past}, headers=ADMIN
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/v1/tokens", json={"name": "x", "scopes": ["tokens:manage"]}, headers=ADMIN
        ).status_code
        == 422
    )
    assert (
        client.post("/api/v1/tokens", json={"name": "x", "scopes": []}, headers=ADMIN).status_code
        == 422
    )
