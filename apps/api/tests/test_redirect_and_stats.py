from datetime import timedelta

from fastapi.testclient import TestClient
from sqlmodel import Session, select

from app.db import utcnow
from app.models import Click, Link
from tests.conftest import ADMIN

IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148"
DESKTOP = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36"


def make_link(
    client: TestClient, alias: str = "golink", url: str = "https://example.com/target"
) -> None:
    assert (
        client.post("/api/v1/links", json={"url": url, "alias": alias}, headers=ADMIN).status_code
        == 201
    )


def test_redirect_logs_click(client: TestClient, session: Session) -> None:
    make_link(client)
    r = client.get(
        "/golink",
        headers={
            "User-Agent": IPHONE,
            "Referer": "https://www.twitter.com/post/1",
            "CF-IPCountry": "in",
        },
    )
    assert r.status_code == 307
    assert r.headers["location"] == "https://example.com/target"
    assert r.headers["cache-control"] == "no-store"

    click = session.exec(select(Click)).one()
    assert (click.country, click.device, click.referrer) == ("IN", "mobile", "twitter.com")
    assert session.exec(select(Link)).one().click_count == 1


def test_head_does_not_count(client: TestClient, session: Session) -> None:
    make_link(client)
    r = client.head("/golink")
    assert (r.status_code, r.headers["location"]) == (307, "https://example.com/target")
    assert session.exec(select(Click)).all() == []


def test_unknown_and_expired(client: TestClient, session: Session) -> None:
    r = client.get("/nope")
    assert (r.status_code, r.json()["code"]) == (404, "link_not_found")
    make_link(client, alias="old")
    link = session.exec(select(Link).where(Link.code == "old")).one()
    link.expires_at = utcnow() - timedelta(seconds=1)
    session.add(link)
    session.commit()
    r = client.get("/old")
    assert (r.status_code, r.json()["code"]) == (410, "link_expired")


def test_root(client: TestClient, make_client) -> None:  # type: ignore[no-untyped-def]
    assert client.get("/").status_code == 404
    c = make_client(root_redirect_url="https://app.example.com")
    r = c.get("/")
    assert (r.status_code, r.headers["location"]) == (302, "https://app.example.com")


def test_api_paths_are_never_shadowed(client: TestClient) -> None:
    assert client.get("/health").json()["status"] == "ok"
    assert client.get("/openapi.json").status_code == 200


def test_stats(client: TestClient) -> None:
    make_link(client)
    for ua, country, ref in [
        (IPHONE, "IN", "https://twitter.com/x"),
        (IPHONE, "IN", None),
        (DESKTOP, "US", "https://github.com/a"),
    ]:
        headers = {"User-Agent": ua, "CF-IPCountry": country}
        if ref:
            headers["Referer"] = ref
        client.get("/golink", headers=headers)

    stats = client.get("/api/v1/links/golink/stats", params={"days": 7}, headers=ADMIN).json()
    assert stats["total_clicks"] == 3
    assert stats["clicks_in_range"] == 3
    assert stats["range"]["days"] == 7
    assert len(stats["clicks_per_day"]) == 7
    assert stats["clicks_per_day"][-1]["clicks"] == 3
    assert sum(d["clicks"] for d in stats["clicks_per_day"][:-1]) == 0
    assert stats["top_countries"][0] == {"country": "IN", "clicks": 2, "percentage": 66.7}
    assert {d["device"]: d["clicks"] for d in stats["devices"]} == {"mobile": 2, "desktop": 1}
    assert {r["referrer"] for r in stats["top_referrers"]} == {
        "twitter.com",
        "direct",
        "github.com",
    }


def test_stats_window_excludes_old_clicks(client: TestClient, session: Session) -> None:
    make_link(client)
    link = session.exec(select(Link)).one()
    assert link.id is not None
    session.add(Click(link_id=link.id, ts=utcnow() - timedelta(days=40), country="DE"))
    session.commit()
    stats = client.get("/api/v1/links/golink/stats", params={"days": 30}, headers=ADMIN).json()
    assert stats["clicks_in_range"] == 0
    assert stats["top_countries"] == []


def test_stats_validation(client: TestClient) -> None:
    make_link(client)
    assert (
        client.get("/api/v1/links/golink/stats", params={"days": 0}, headers=ADMIN).status_code
        == 422
    )
    assert client.get("/api/v1/links/missing/stats", headers=ADMIN).status_code == 404


def test_deleting_a_link_removes_clicks(client: TestClient, session: Session) -> None:
    make_link(client)
    client.get("/golink")
    client.delete("/api/v1/links/golink", headers=ADMIN)
    assert session.exec(select(Click)).all() == []
