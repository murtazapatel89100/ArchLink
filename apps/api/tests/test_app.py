from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy import inspect

from app import __version__
from app.db import make_engine
from app.main import run_migrations
from tests.conftest import make_settings


def test_health_and_security_headers(client: TestClient) -> None:
    r = client.get("/health")
    assert r.json() == {"status": "ok", "version": __version__, "database": "ok"}
    assert r.headers["x-content-type-options"] == "nosniff"


def test_health_reports_database_errors(client: TestClient) -> None:
    client.app.state.engine.dispose()  # type: ignore[attr-defined]
    client.app.state.engine = make_engine("sqlite:////nonexistent/dir/db.sqlite")  # type: ignore[attr-defined]
    r = client.get("/health")
    assert (r.status_code, r.json()["database"]) == (503, "error")


def test_docs_can_be_disabled(make_client) -> None:  # type: ignore[no-untyped-def]
    c = make_client(docs_enabled=False)
    assert c.get("/openapi.json").status_code == 404


def test_cors(client: TestClient) -> None:
    r = client.options(
        "/api/v1/links",
        headers={"Origin": "http://localhost:3000", "Access-Control-Request-Method": "POST"},
    )
    assert r.headers["access-control-allow-origin"] == "http://localhost:3000"


def test_unknown_method_and_internal_errors(client: TestClient, monkeypatch) -> None:  # type: ignore[no-untyped-def]
    assert client.put("/api/v1/links").json()["code"] == "method_not_allowed"

    from app.routes import health

    def boom(*_a: object, **_k: object) -> None:
        raise RuntimeError("boom")

    monkeypatch.setattr(health, "Health", boom)
    with TestClient(client.app, raise_server_exceptions=False) as c:
        r = c.get("/health")
    assert (r.status_code, r.json()["code"]) == (500, "internal_error")


def test_migrations_create_the_schema(tmp_path: Path) -> None:
    url = f"sqlite:///{tmp_path / 'm.db'}"
    run_migrations(url)
    engine = make_engine(url)
    tables = set(inspect(engine).get_table_names())
    engine.dispose()
    assert {"users", "links", "clicks", "api_tokens", "login_requests", "alembic_version"} <= tables


def test_wildcard_cors_refused_in_production() -> None:
    import pytest
    from pydantic import ValidationError

    with pytest.raises(ValidationError):
        make_settings(environment="production", cors_origins="*")


def test_settings_parse_csv() -> None:
    s = make_settings(
        cors_origins="https://a.com, https://b.com", public_base_url="https://x.test/"
    )
    assert s.cors_origins == ["https://a.com", "https://b.com"]
    assert s.public_base_url == "https://x.test"
