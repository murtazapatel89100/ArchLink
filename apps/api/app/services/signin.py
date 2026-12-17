"""The sign-in broker: login requests, one-time codes, PKCE exchange, user upsert (ADR-0013)."""

import html
from datetime import timedelta
from urllib.parse import urlencode, urlsplit

from fastapi.responses import HTMLResponse, RedirectResponse, Response
from sqlmodel import Session, col, delete, select

from app.config import Settings
from app.db import utcnow
from app.errors import AppError
from app.models import ApiToken, LoginRequest, User
from app.services.identity import Identity, pkce_challenge, random_secret
from app.services.tokens import hash_token, mint

LOGIN_REQUEST_TTL = timedelta(minutes=10)
CODE_TTL = timedelta(seconds=60)
OOB = "oob"


def redirect_allowed(uri: str, settings: Settings) -> bool:
    if uri == OOB or uri in settings.auth_redirect_uris:
        return True
    parts = urlsplit(uri)
    return (
        parts.scheme == "http"
        and parts.hostname in ("127.0.0.1", "localhost")
        and not parts.username
        and not parts.password
    )


def email_allowed(email: str, settings: Settings, *, dev: bool) -> bool:
    if settings.auth_allow_any_email:
        return True
    emails = {e.lower() for e in settings.auth_allowed_emails}
    domains = {d.lower().lstrip("@") for d in settings.auth_allowed_domains}
    if not emails and not domains:
        # Fail closed for Google. The dev provider is local-only: empty allowlist means "anyone".
        return dev
    return email in emails or email.rsplit("@", 1)[-1] in domains


def start_login(
    session: Session, uri: str, client_state: str, code_challenge: str, method: str
) -> LoginRequest:
    if method != "S256":
        raise AppError(400, "invalid_request", "code_challenge_method must be S256")
    if not 43 <= len(code_challenge) <= 128:
        raise AppError(400, "invalid_request", "code_challenge must be 43-128 characters")
    now = utcnow()
    session.exec(delete(LoginRequest).where(col(LoginRequest.expires_at) < now))
    request = LoginRequest(
        client_redirect_uri=uri,
        client_state=client_state,
        code_challenge=code_challenge,
        nonce=random_secret(16),
        expires_at=now + LOGIN_REQUEST_TTL,
    )
    session.add(request)
    session.commit()
    session.refresh(request)
    return request


def pending_request(session: Session, state: str) -> LoginRequest:
    request = session.get(LoginRequest, state)
    if request is None or request.used_at is not None or request.expires_at <= utcnow():
        raise AppError(400, "invalid_grant", "This sign-in attempt expired — please start again")
    return request


def upsert_user(session: Session, settings: Settings, identity: Identity, *, dev: bool) -> User:
    if not identity.email_verified:
        raise AppError(403, "email_not_allowed", "Your Google email address isn't verified")
    if not email_allowed(identity.email, settings, dev=dev):
        raise AppError(403, "email_not_allowed", f"{identity.email} isn't allowed on this server")

    user = session.exec(select(User).where(User.google_sub == identity.subject)).first()
    if user is None:
        user = session.exec(select(User).where(User.email == identity.email)).first()
    now = utcnow()
    if user is None:
        user = User(email=identity.email, google_sub=identity.subject)
    if user.disabled_at is not None:
        raise AppError(403, "forbidden", "This account has been disabled")
    user.google_sub = identity.subject
    user.email = identity.email
    user.name = identity.name or user.name
    user.avatar_url = identity.picture or user.avatar_url
    user.role = (
        "admin" if identity.email in {e.lower() for e in settings.admin_emails} else "member"
    )
    user.last_login_at = now
    session.add(user)
    session.commit()
    session.refresh(user)
    return user


def finish_login(session: Session, request: LoginRequest, user: User) -> Response:
    """Issue the one-time code and hand it to the client (redirect, or a page for `oob`)."""
    code = random_secret(32)
    request.user_id = user.id
    request.auth_code_hash = hash_token(code)
    request.code_expires_at = utcnow() + CODE_TTL
    session.add(request)
    session.commit()

    if request.client_redirect_uri == OOB:
        return code_page(code)
    sep = "&" if "?" in request.client_redirect_uri else "?"
    query = urlencode({"code": code, "state": request.client_state})
    return RedirectResponse(f"{request.client_redirect_uri}{sep}{query}", status_code=302)


def fail_login(request: LoginRequest, error: str, description: str) -> Response:
    if request.client_redirect_uri == OOB:
        return page("Sign-in failed", f"<p>{html.escape(description)}</p>", status=400)
    sep = "&" if "?" in request.client_redirect_uri else "?"
    query = urlencode(
        {"error": error, "error_description": description, "state": request.client_state}
    )
    return RedirectResponse(f"{request.client_redirect_uri}{sep}{query}", status_code=302)


def exchange(
    session: Session, settings: Settings, code: str, verifier: str, client_name: str
) -> tuple[str, ApiToken, User]:
    request = session.exec(
        select(LoginRequest).where(LoginRequest.auth_code_hash == hash_token(code))
    ).first()
    now = utcnow()
    if (
        request is None
        or request.used_at is not None
        or request.user_id is None
        or request.code_expires_at is None
        or request.code_expires_at <= now
    ):
        raise AppError(400, "invalid_grant", "The sign-in code is invalid or has expired")
    if pkce_challenge(verifier) != request.code_challenge:
        raise AppError(400, "invalid_grant", "code_verifier does not match")
    request.used_at = now
    session.add(request)

    user = session.get(User, request.user_id)
    if user is None or user.disabled_at is not None:
        raise AppError(403, "forbidden", "This account has been disabled")

    secret, prefix, token_hash = mint("session")
    token = ApiToken(
        kind="session",
        owner_id=user.id,
        name=client_name,
        prefix=prefix,
        token_hash=token_hash,
        scopes="links:read links:write stats:read",
        expires_at=now + timedelta(days=settings.session_token_ttl_days),
    )
    session.add(token)
    session.commit()
    session.refresh(token)
    return secret, token, user


PAGE_STYLE = (
    "body{font-family:system-ui,sans-serif;background:#0b0f14;color:#fff;display:grid;"
    "place-items:center;min-height:100vh;margin:0}main{background:#111827;border:1px solid #2a3441;"
    "border-radius:12px;padding:32px;max-width:420px;width:90%}h1{font-size:20px;margin:0 0 12px}"
    "p{color:#9ca3af;line-height:1.5}code{display:block;font-size:15px;background:#0b0f14;"
    "border:1px solid #2a3441;border-radius:8px;padding:12px;word-break:break-all;color:#22d3ee}"
    "label{display:block;margin:12px 0 4px;color:#9ca3af;font-size:13px}input{width:100%;"
    "box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid #2a3441;"
    "background:#0b0f14;color:#fff}button{margin-top:16px;width:100%;padding:10px;border:0;"
    "border-radius:8px;background:linear-gradient(135deg,#8b5cf6,#22d3ee);font-weight:600}"
)


def page(title: str, body: str, status: int = 200) -> HTMLResponse:
    return HTMLResponse(
        f"<!doctype html><html lang=en><meta charset=utf-8>"
        f"<meta name=viewport content='width=device-width,initial-scale=1'>"
        f"<meta name=robots content=noindex><title>{html.escape(title)} · ArchLink</title>"
        f"<style>{PAGE_STYLE}</style><main><h1>{html.escape(title)}</h1>{body}</main></html>",
        status_code=status,
        headers={"Cache-Control": "no-store"},
    )


def code_page(code: str) -> HTMLResponse:
    return page(
        "Signed in",
        "<p>Copy this one-time code back into your terminal. It expires in 60 seconds.</p>"
        f"<code>{html.escape(code)}</code>",
    )
