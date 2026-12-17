from datetime import timedelta

from fastapi.testclient import TestClient

from app.db import utcnow
from tests.conftest import ADMIN, BASE


def create(client: TestClient, headers: dict[str, str] = ADMIN, **body: object) -> object:
    return client.post(
        "/api/v1/links", json={"url": "https://example.com/long", **body}, headers=headers
    )


def test_create_generated_code(client: TestClient) -> None:
    r = client.post("/api/v1/links", json={"url": "https://example.com/a?b=1"}, headers=ADMIN)
    assert r.status_code == 201
    body = r.json()
    assert len(body["code"]) == 7
    assert body["short_url"] == f"{BASE}/{body['code']}"
    assert body["target_url"] == "https://example.com/a?b=1"
    assert body["is_custom"] is False
    assert body["is_guest"] is False
    assert body["click_count"] == 0
    assert r.headers["location"] == f"/api/v1/links/{body['code']}"


def test_create_with_alias_and_expiry(client: TestClient) -> None:
    expires = (utcnow() + timedelta(days=3)).isoformat()
    r = client.post(
        "/api/v1/links",
        json={"url": "https://example.com", "alias": "promo", "expires_at": expires},
        headers=ADMIN,
    )
    assert r.status_code == 201
    assert r.json()["code"] == "promo"
    assert r.json()["is_custom"] is True
    assert r.json()["is_expired"] is False


def test_duplicate_alias_is_409(client: TestClient) -> None:
    assert (
        client.post(
            "/api/v1/links", json={"url": "https://a.com", "alias": "dup"}, headers=ADMIN
        ).status_code
        == 201
    )
    r = client.post("/api/v1/links", json={"url": "https://b.com", "alias": "dup"}, headers=ADMIN)
    assert r.status_code == 409
    assert r.json() == {"detail": "Alias 'dup' is already taken", "code": "alias_taken"}


def test_reserved_and_invalid_aliases(client: TestClient) -> None:
    r = client.post("/api/v1/links", json={"url": "https://a.com", "alias": "docs"}, headers=ADMIN)
    assert (r.status_code, r.json()["code"]) == (422, "alias_reserved")
    r = client.post(
        "/api/v1/links", json={"url": "https://a.com", "alias": "no spaces"}, headers=ADMIN
    )
    assert (r.status_code, r.json()["code"]) == (422, "validation_error")
    r = client.post("/api/v1/links", json={"url": "https://a.com", "alias": "ab"}, headers=ADMIN)
    assert r.status_code == 422


def test_invalid_urls(client: TestClient) -> None:
    for url in ("ftp://example.com", "not a url", "https://localhostx", f"{BASE}/loop"):
        r = client.post("/api/v1/links", json={"url": url}, headers=ADMIN)
        assert r.status_code == 422, url
    r = client.post("/api/v1/links", json={"url": "ftp://example.com"}, headers=ADMIN)
    assert r.json()["code"] == "validation_error"
    assert r.json()["errors"][0]["field"] == "url"


def test_past_expiry_rejected(client: TestClient) -> None:
    past = (utcnow() - timedelta(minutes=1)).isoformat()
    r = client.post(
        "/api/v1/links", json={"url": "https://a.com", "expires_at": past}, headers=ADMIN
    )
    assert r.status_code == 422


def test_blocked_domains(make_client) -> None:  # type: ignore[no-untyped-def]
    c = make_client(blocked_domains=["evil.test"])
    r = c.post("/api/v1/links", json={"url": "https://sub.evil.test/x"}, headers=ADMIN)
    assert (r.status_code, r.json()["code"]) == (422, "domain_blocked")


def test_list_paginates_and_searches(client: TestClient) -> None:
    for i in range(5):
        client.post(
            "/api/v1/links",
            json={"url": f"https://site{i}.com", "alias": f"alias-{i}"},
            headers=ADMIN,
        )
    r = client.get("/api/v1/links", params={"size": 2, "page": 2}, headers=ADMIN)
    body = r.json()
    assert (body["total"], body["page"], body["size"], body["pages"]) == (5, 2, 2, 3)
    assert [i["code"] for i in body["items"]] == ["alias-2", "alias-1"]
    r = client.get("/api/v1/links", params={"q": "SITE3"}, headers=ADMIN)
    assert [i["code"] for i in r.json()["items"]] == ["alias-3"]


def test_list_can_hide_expired(client: TestClient, session) -> None:  # type: ignore[no-untyped-def]
    from sqlmodel import select

    from app.models import Link

    client.post("/api/v1/links", json={"url": "https://a.com", "alias": "old"}, headers=ADMIN)
    client.post("/api/v1/links", json={"url": "https://b.com", "alias": "fresh"}, headers=ADMIN)
    link = session.exec(select(Link).where(Link.code == "old")).one()
    link.expires_at = utcnow() - timedelta(seconds=1)
    session.add(link)
    session.commit()
    codes = [
        i["code"]
        for i in client.get(
            "/api/v1/links", params={"include_expired": False}, headers=ADMIN
        ).json()["items"]
    ]
    assert codes == ["fresh"]


def test_get_and_delete(client: TestClient) -> None:
    client.post("/api/v1/links", json={"url": "https://a.com", "alias": "gone"}, headers=ADMIN)
    assert client.get("/api/v1/links/gone", headers=ADMIN).json()["code"] == "gone"
    assert client.delete("/api/v1/links/gone", headers=ADMIN).status_code == 204
    r = client.get("/api/v1/links/gone", headers=ADMIN)
    assert (r.status_code, r.json()["code"]) == (404, "link_not_found")
    assert client.delete("/api/v1/links/gone", headers=ADMIN).status_code == 404


def test_code_collision_retries(client: TestClient, monkeypatch) -> None:  # type: ignore[no-untyped-def]
    from app.services import shortcode

    codes = iter(["SAMECOD", "SAMECOD", "OTHERCD"])
    monkeypatch.setattr(shortcode, "generate", lambda _n: next(codes))
    assert (
        client.post("/api/v1/links", json={"url": "https://a.com"}, headers=ADMIN).json()["code"]
        == "SAMECOD"
    )
    assert (
        client.post("/api/v1/links", json={"url": "https://b.com"}, headers=ADMIN).json()["code"]
        == "OTHERCD"
    )


def test_code_space_exhausted(client: TestClient, monkeypatch) -> None:  # type: ignore[no-untyped-def]
    from app.services import shortcode

    monkeypatch.setattr(shortcode, "generate", lambda _n: "FIXEDCD")
    client.post("/api/v1/links", json={"url": "https://a.com"}, headers=ADMIN)
    r = client.post("/api/v1/links", json={"url": "https://b.com"}, headers=ADMIN)
    assert (r.status_code, r.json()["code"]) == (503, "code_space_exhausted")


def test_create_rate_limited(make_client) -> None:  # type: ignore[no-untyped-def]
    c = make_client(rate_limit_create="2/minute")
    for _ in range(2):
        assert (
            c.post("/api/v1/links", json={"url": "https://a.com"}, headers=ADMIN).status_code == 201
        )
    r = c.post("/api/v1/links", json={"url": "https://a.com"}, headers=ADMIN)
    assert (r.status_code, r.json()["code"]) == (429, "rate_limited")
    assert int(r.headers["retry-after"]) >= 1
