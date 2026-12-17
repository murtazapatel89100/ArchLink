from fastapi.testclient import TestClient

from tests.conftest import ADMIN, bearer


def test_members_only_see_their_own_links(client: TestClient, make_user, make_token) -> None:  # type: ignore[no-untyped-def]
    alice, bob = make_user(), make_user()
    a, b = make_token(user=alice, kind="session"), make_token(user=bob, kind="session")

    client.post(
        "/api/v1/links", json={"url": "https://a.com", "alias": "alices"}, headers=bearer(a)
    )
    client.post("/api/v1/links", json={"url": "https://b.com", "alias": "bobs"}, headers=bearer(b))
    client.post("/api/v1/links", json={"url": "https://root.com", "alias": "roots"}, headers=ADMIN)

    assert [i["code"] for i in client.get("/api/v1/links", headers=bearer(a)).json()["items"]] == [
        "alices"
    ]
    # Another user's link is a 404, never a 403 (doesn't reveal that the code exists).
    for path in ("/api/v1/links/bobs", "/api/v1/links/bobs/stats"):
        assert client.get(path, headers=bearer(a)).status_code == 404
    assert client.delete("/api/v1/links/bobs", headers=bearer(a)).status_code == 404
    # Admin-owned links are invisible to members too.
    assert client.get("/api/v1/links/roots", headers=bearer(a)).status_code == 404


def test_admins_see_everything_and_can_filter(client: TestClient, make_user, make_token) -> None:  # type: ignore[no-untyped-def]
    member, admin = make_user(), make_user(role="admin")
    m, ad = make_token(user=member, kind="session"), make_token(user=admin, kind="session")
    client.post(
        "/api/v1/links", json={"url": "https://a.com", "alias": "members"}, headers=bearer(m)
    )
    client.post(
        "/api/v1/links", json={"url": "https://b.com", "alias": "admins"}, headers=bearer(ad)
    )

    all_codes = {i["code"] for i in client.get("/api/v1/links", headers=bearer(ad)).json()["items"]}
    assert all_codes == {"members", "admins"}
    mine = client.get("/api/v1/links", params={"owner": "me"}, headers=bearer(ad)).json()["items"]
    assert [i["code"] for i in mine] == ["admins"]
    theirs = client.get("/api/v1/links", params={"owner": member.id}, headers=bearer(ad)).json()[
        "items"
    ]
    assert [(i["code"], i["owner"]["email"]) for i in theirs] == [("members", member.email)]


def test_root_tokens_act_as_admin(client: TestClient, make_user, make_token) -> None:  # type: ignore[no-untyped-def]
    member = make_user()
    client.post(
        "/api/v1/links",
        json={"url": "https://a.com", "alias": "theirs"},
        headers=bearer(make_token(user=member, kind="session")),
    )
    root_token = make_token(user=None)
    assert client.get("/api/v1/links/theirs", headers=bearer(root_token)).status_code == 200
