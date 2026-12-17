from datetime import timedelta

from fastapi.testclient import TestClient
from sqlmodel import Session, select

from app.db import utcnow
from app.models import ApiToken, Click, Link, User
from tests.conftest import ADMIN, bearer


def test_sparklines_in_list(client: TestClient, session: Session) -> None:
    client.post("/api/v1/links", json={"url": "https://a.com", "alias": "spark"}, headers=ADMIN)
    client.get("/spark")
    client.get("/spark")
    link = session.exec(select(Link)).one()
    assert link.id is not None
    session.add(Click(link_id=link.id, ts=utcnow() - timedelta(days=3)))
    session.add(Click(link_id=link.id, ts=utcnow() - timedelta(days=30)))  # outside the window
    session.commit()

    plain = client.get("/api/v1/links", headers=ADMIN).json()["items"][0]
    assert plain["sparkline"] is None
    item = client.get("/api/v1/links", params={"include_sparkline": True}, headers=ADMIN).json()[
        "items"
    ][0]
    assert len(item["sparkline"]) == 14
    assert item["sparkline"][-1] == 2
    assert item["sparkline"][-4] == 1
    assert sum(item["sparkline"]) == 3


def test_overview(client: TestClient, make_user, make_token) -> None:  # type: ignore[no-untyped-def]
    member = make_user()
    token = make_token(user=member, kind="session")
    for alias in ("one", "two"):
        client.post(
            "/api/v1/links",
            json={"url": f"https://{alias}.com", "alias": alias},
            headers=bearer(token),
        )
    client.post(
        "/api/v1/links", json={"url": "https://root.com", "alias": "rootlink"}, headers=ADMIN
    )
    for path in ("/one", "/one", "/two", "/rootlink"):
        client.get(path)

    mine = client.get("/api/v1/stats/overview", params={"days": 7}, headers=bearer(token)).json()
    assert (mine["links"], mine["total_clicks"], mine["clicks_in_range"]) == (2, 3, 3)
    assert len(mine["clicks_per_day"]) == 7
    assert [(t["code"], t["clicks"]) for t in mine["top_links"]] == [("one", 2), ("two", 1)]

    everything = client.get("/api/v1/stats/overview", headers=ADMIN).json()
    assert (everything["links"], everything["total_clicks"]) == (3, 4)


def test_overview_with_no_links(client: TestClient) -> None:
    body = client.get("/api/v1/stats/overview", headers=ADMIN).json()
    assert (body["links"], body["total_clicks"], body["top_links"]) == (0, 0, [])


def test_delete_account(client: TestClient, session: Session, make_user, make_token) -> None:  # type: ignore[no-untyped-def]
    user = make_user()
    token = make_token(user=user, kind="session")
    make_token(user=user)  # an API token too
    client.post(
        "/api/v1/links", json={"url": "https://a.com", "alias": "mine"}, headers=bearer(token)
    )
    client.get("/mine")

    assert client.delete("/api/v1/auth/account", headers=bearer(token)).status_code == 204
    assert session.exec(select(User)).all() == []
    assert session.exec(select(Link)).all() == []
    assert session.exec(select(Click)).all() == []
    assert session.exec(select(ApiToken)).all() == []
    assert client.get("/api/v1/auth/me", headers=bearer(token)).status_code == 401


def test_delete_account_needs_a_session(client: TestClient) -> None:
    assert client.delete("/api/v1/auth/account", headers=ADMIN).status_code == 400
