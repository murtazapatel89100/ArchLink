"""ArchLink API application factory."""

import logging
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from jwt import PyJWKClient
from limits.storage import storage_from_string
from limits.strategies import MovingWindowRateLimiter

from app import __version__
from app.config import Settings, get_settings
from app.db import make_engine
from app.errors import install_error_handlers
from app.routes import auth, guest, health, links, redirect, stats, tokens, users
from app.services.identity import GOOGLE_JWKS

SECURITY_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "DENY",
}


def run_migrations(database_url: str) -> None:
    from pathlib import Path

    from alembic import command
    from alembic.config import Config

    cfg = Config(str(Path(__file__).resolve().parent.parent / "alembic.ini"))
    cfg.set_main_option("sqlalchemy.url", database_url)
    command.upgrade(cfg, "head")


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    logging.basicConfig(level=settings.log_level.upper())

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        if settings.run_migrations_on_startup:
            run_migrations(settings.database_url)
        yield
        app.state.http.close()
        app.state.http.close()
        app.state.engine.dispose()

    docs = settings.docs_enabled
    app = FastAPI(
        title="ArchLink API",
        version=__version__,
        summary="Self-hosted URL shortener with click analytics.",
        lifespan=lifespan,
        docs_url="/docs" if docs else None,
        redoc_url="/redoc" if docs else None,
        openapi_url="/openapi.json" if docs else None,
    )
    app.state.settings = settings
    app.state.engine = make_engine(settings.database_url)
    app.state.limiter = MovingWindowRateLimiter(
        storage_from_string(settings.rate_limit_storage_uri)
    )
    app.state.http = httpx.Client(timeout=10)
    app.state.google_keys = PyJWKClient(GOOGLE_JWKS, cache_keys=True)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "X-API-Key", "Content-Type"],
        expose_headers=["Location", "Retry-After"],
    )

    @app.middleware("http")
    async def security_headers(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        response = await call_next(request)
        for name, value in SECURITY_HEADERS.items():
            response.headers.setdefault(name, value)
        return response

    install_error_handlers(app)

    # Order matters: the catch-all redirect must come last so it never shadows API routes.
    for router in (
        health.router,
        auth.router,
        tokens.router,
        users.router,
        guest.router,
        links.router,
        stats.router,
        stats.overview_router,
    ):
        app.include_router(router)
    app.include_router(redirect.router)
    return app


def __getattr__(name: str) -> FastAPI:
    # `fastapi dev` / FastAPI Cloud import `app.main:app`; build it lazily so tests can use
    # create_app() with their own settings without reading the environment.
    if name == "app":
        application = create_app()
        globals()["app"] = application
        return application
    raise AttributeError(name)
