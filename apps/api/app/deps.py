"""Request dependencies: credentials → Principal, scopes, client IP, rate limits."""

import secrets
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Annotated

from fastapi import Depends, Request
from limits import parse
from limits.strategies import RateLimiter
from sqlmodel import select

from app.config import Settings
from app.db import SessionDep, utcnow
from app.errors import AppError
from app.models import ApiToken, User
from app.schemas import ALL_SCOPES
from app.services.tokens import hash_token, looks_like_token


def get_app_settings(request: Request) -> Settings:
    """Settings of the running app (tests build apps with their own settings)."""
    settings: Settings = request.app.state.settings
    return settings


SettingsDep = Annotated[Settings, Depends(get_app_settings)]

LAST_USED_RESOLUTION = timedelta(minutes=1)


@dataclass(frozen=True)
class Principal:
    """Who is making the request, whatever credential they used."""

    kind: str  # "admin_key" | "token" | "session"
    scopes: frozenset[str]
    is_admin: bool
    user: User | None = None
    token_id: str | None = None
    expires_at: datetime | None = field(default=None)

    @property
    def rate_key(self) -> str:
        return f"{self.kind}:{self.token_id or 'admin'}"


def _credential(request: Request) -> str | None:
    auth = request.headers.get("authorization", "")
    if auth.lower().startswith("bearer "):
        return auth[7:].strip() or None
    return request.headers.get("x-api-key") or None


def _unauthorized(detail: str = "Missing or invalid credential") -> AppError:
    return AppError(401, "unauthorized", detail, headers={"WWW-Authenticate": "Bearer"})


def resolve_principal(
    request: Request, session: SessionDep, settings: SettingsDep
) -> Principal | None:
    credential = _credential(request)
    if credential is None:
        return None

    if secrets.compare_digest(credential, settings.archlink_api_key.get_secret_value()):
        return Principal(kind="admin_key", scopes=frozenset(ALL_SCOPES), is_admin=True)

    if not looks_like_token(credential):
        raise _unauthorized()

    token = session.exec(
        select(ApiToken).where(ApiToken.token_hash == hash_token(credential))
    ).first()
    now = utcnow()
    if token is None or token.revoked_at is not None:
        raise _unauthorized()
    if token.expires_at is not None and token.expires_at <= now:
        raise _unauthorized("Credential has expired")
    if token.kind == "api" and not settings.tokens_enabled:
        raise _unauthorized("API tokens are disabled on this server")

    user = session.get(User, token.owner_id) if token.owner_id else None
    if user is not None and user.disabled_at is not None:
        raise _unauthorized("Account is disabled")

    if token.last_used_at is None or now - token.last_used_at > LAST_USED_RESOLUTION:
        token.last_used_at = now
        session.add(token)
        session.commit()
        session.refresh(token)

    scopes = frozenset(ALL_SCOPES) if token.kind == "session" else frozenset(token.scopes.split())
    # Tokens minted with the admin key have no owner and act as root.
    is_admin = user is None or user.role == "admin"
    return Principal(
        kind="session" if token.kind == "session" else "token",
        scopes=scopes,
        is_admin=is_admin,
        user=user,
        token_id=token.id,
        expires_at=token.expires_at,
    )


OptionalPrincipalDep = Annotated[Principal | None, Depends(resolve_principal)]


def require_principal(principal: OptionalPrincipalDep) -> Principal:
    if principal is None:
        raise _unauthorized()
    return principal


PrincipalDep = Annotated[Principal, Depends(require_principal)]


def require_scope(scope: str) -> Callable[[Principal], Principal]:
    def dependency(principal: PrincipalDep) -> Principal:
        if scope not in principal.scopes:
            raise AppError(403, "forbidden", f"This credential lacks the '{scope}' scope")
        return principal

    return dependency


def require_token_manager(principal: PrincipalDep) -> Principal:
    """Token management needs the admin key or a signed-in session — never another token."""
    if principal.kind == "token":
        raise AppError(403, "forbidden", "API tokens cannot manage tokens")
    return principal


def require_admin(principal: PrincipalDep) -> Principal:
    if not principal.is_admin:
        raise AppError(403, "forbidden", "Admins only")
    return principal


def client_ip(request: Request, settings: Settings) -> str | None:
    if settings.trust_proxy_headers:
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            return forwarded.split(",")[0].strip()
    return request.client.host if request.client else None


def rate_limit(limit_setting: str, key: str, request: Request) -> None:
    """Consume one hit for `key` against the limit named by settings attribute `limit_setting`."""
    settings: Settings = request.app.state.settings
    limiter: RateLimiter = request.app.state.limiter
    item = parse(getattr(settings, limit_setting))
    namespace = f"{limit_setting}:{key}"
    if not limiter.hit(item, namespace):
        stats = limiter.get_window_stats(item, namespace)
        retry_after = max(1, int(stats.reset_time - utcnow().timestamp()))
        raise AppError(
            429,
            "rate_limited",
            f"Too many requests — try again in {retry_after}s",
            headers={
                "Retry-After": str(retry_after),
                "X-RateLimit-Limit": str(item.amount),
                "X-RateLimit-Remaining": "0",
            },
        )
