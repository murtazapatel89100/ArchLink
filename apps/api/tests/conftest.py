import os
from collections.abc import Callable, Iterator
from datetime import timedelta
from typing import Any

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlmodel import Session, SQLModel

from app.config import Settings
from app.db import utcnow
from app.main import create_app
from app.models import ApiToken, User
from app.services.tokens import mint

ADMIN_KEY = "test-admin-key-0123456789"
BASE = "https://go.example.test"


def make_settings(**overrides: Any) -> Settings:
    values: dict[str, Any] = {
        "archlink_api_key": ADMIN_KEY,
        "database_url": os.environ.get("TEST_DATABASE_URL", "sqlite://"),
        "public_base_url": BASE,
        "environment": "test",
        "rate_limit_create": "1000/minute",
        "rate_limit_guest": "1000/minute",
        "rate_limit_auth": "1000/minute",
        "geo_country_headers": ["cf-ipcountry"],
    }
    values.update(overrides)
    return Settings(_env_file=None, **values)  # type: ignore[call-arg]


def build_app(**overrides: Any) -> FastAPI:
    app = create_app(make_settings(**overrides))
    SQLModel.metadata.drop_all(app.state.engine)
    SQLModel.metadata.create_all(app.state.engine)
    return app


@pytest.fixture
def app() -> Iterator[FastAPI]:
    application = build_app()
    yield application
    application.state.engine.dispose()


@pytest.fixture
def client(app: FastAPI) -> Iterator[TestClient]:
    with TestClient(app, base_url=BASE, follow_redirects=False) as c:
        yield c


@pytest.fixture
def make_client() -> Iterator[Callable[..., TestClient]]:
    """Build a client for an app with custom settings."""
    clients: list[TestClient] = []

    def factory(**overrides: Any) -> TestClient:
        c = TestClient(build_app(**overrides), base_url=BASE, follow_redirects=False)
        c.__enter__()
        clients.append(c)
        return c

    yield factory
    for c in clients:
        c.__exit__(None, None, None)


@pytest.fixture
def session(app: FastAPI) -> Iterator[Session]:
    with Session(app.state.engine) as s:
        yield s


ADMIN = {"X-API-Key": ADMIN_KEY}


def bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def make_user(session: Session) -> Callable[..., User]:
    counter = {"n": 0}

    def factory(role: str = "member", email: str | None = None) -> User:
        counter["n"] += 1
        user = User(
            email=email or f"user{counter['n']}@example.com",
            google_sub=f"sub-{counter['n']}-{role}",
            role=role,
            name=f"User {counter['n']}",
        )
        session.add(user)
        session.commit()
        session.refresh(user)
        return user

    return factory


@pytest.fixture
def make_token(session: Session) -> Callable[..., str]:
    def factory(
        user: User | None = None,
        kind: str = "api",
        scopes: str = "links:read links:write stats:read",
        expires_in: timedelta | None = None,
        revoked: bool = False,
    ) -> str:
        secret, prefix, token_hash = mint(kind)
        session.add(
            ApiToken(
                kind=kind,
                owner_id=user.id if user else None,
                name="test",
                prefix=prefix,
                token_hash=token_hash,
                scopes=scopes,
                expires_at=utcnow() + expires_in if expires_in else None,
                revoked_at=utcnow() if revoked else None,
            )
        )
        session.commit()
        return secret

    return factory
