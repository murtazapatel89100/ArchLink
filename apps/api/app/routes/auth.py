"""Sign-in broker endpoints (docs/api.md → Google sign-in)."""

import html
from typing import Annotated, Literal

from fastapi import Form, Query, Request, Response
from fastapi.responses import RedirectResponse
from sqlmodel import col, select
from sqlmodel import delete as sql_delete

from app.db import SessionDep, utcnow
from app.deps import PrincipalDep, SettingsDep, client_ip, rate_limit
from app.errors import AppError
from app.models import ApiToken, Link, LoginRequest, User
from app.routes.auth_info import router
from app.schemas import AuthTokenRequest, AuthTokenResponse, ErrorResponse
from app.services import signin
from app.services.identity import GoogleProvider, Identity
from app.services.users import user_out

__all__ = ["router"]


def _google(request: Request) -> GoogleProvider:
    settings = request.app.state.settings
    if not settings.google_enabled:
        raise AppError(404, "google_auth_disabled", "Google sign-in is not configured")
    return GoogleProvider(settings, request.app.state.http, request.app.state.google_keys)


def _callback_url(request: Request) -> str:
    return f"{request.app.state.settings.public_base_url}/api/v1/auth/google/callback"


@router.get(
    "/google/start",
    status_code=302,
    responses={400: {"model": ErrorResponse}, 404: {"model": ErrorResponse}},
    summary="Begin sign-in (browser). Redirects to Google, or to the dev sign-in page.",
)
def google_start(
    request: Request,
    session: SessionDep,
    settings: SettingsDep,
    redirect_uri: str,
    code_challenge: str,
    state: Annotated[str, Query(max_length=256)] = "",
    code_challenge_method: str = "S256",
    provider: Literal["google", "dev"] | None = None,
) -> RedirectResponse:
    rate_limit("rate_limit_auth", f"ip:{client_ip(request, settings)}", request)
    if not signin.redirect_allowed(redirect_uri, settings):
        raise AppError(400, "invalid_redirect_uri", "redirect_uri is not allowed")
    use_dev = provider == "dev" or (provider is None and not settings.google_enabled)
    if use_dev and not settings.dev_login_enabled:
        raise AppError(404, "google_auth_disabled", "Sign-in is not configured on this server")
    google = None if use_dev else _google(request)

    login = signin.start_login(session, redirect_uri, state, code_challenge, code_challenge_method)
    if google is None:
        return RedirectResponse(f"/api/v1/auth/dev?state={login.id}", status_code=302)
    return RedirectResponse(
        google.authorize_url(login.id, login.nonce, _callback_url(request)), status_code=302
    )


@router.get("/google/callback", include_in_schema=False)
def google_callback(
    request: Request,
    session: SessionDep,
    settings: SettingsDep,
    state: str,
    code: str | None = None,
    error: str | None = None,
) -> Response:
    login = signin.pending_request(session, state)
    if error or not code:
        return signin.fail_login(login, "access_denied", "Sign-in was cancelled")
    try:
        identity = _google(request).identity(code, login.nonce, _callback_url(request))
        user = signin.upsert_user(session, settings, identity, dev=False)
    except AppError as exc:
        if exc.status == 502:
            raise
        return signin.fail_login(login, exc.code, exc.detail)
    return signin.finish_login(session, login, user)


def _dev_enabled(settings: SettingsDep) -> None:
    if not settings.dev_login_enabled:
        raise AppError(404, "not_found", "Not found")


@router.get("/dev", include_in_schema=False)
def dev_page(session: SessionDep, settings: SettingsDep, state: str) -> Response:
    _dev_enabled(settings)
    signin.pending_request(session, state)
    form = (
        "<p>Development sign-in — stands in for Google on this local server.</p>"
        "<form method=post action='/api/v1/auth/dev'>"
        f"<input type=hidden name=state value='{html.escape(state, quote=True)}'>"
        "<label for=email>Email</label>"
        "<input id=email name=email type=email required value='dev@example.com'>"
        "<label for=name>Name</label><input id=name name=name value='Dev User'>"
        "<button type=submit>Continue</button></form>"
    )
    return signin.page("Sign in to ArchLink", form)


@router.post("/dev", include_in_schema=False)
def dev_submit(
    request: Request,
    session: SessionDep,
    settings: SettingsDep,
    state: Annotated[str, Form()],
    email: Annotated[str, Form(max_length=320)],
    name: Annotated[str, Form(max_length=128)] = "",
) -> Response:
    _dev_enabled(settings)
    rate_limit("rate_limit_auth", f"ip:{client_ip(request, settings)}", request)
    login = signin.pending_request(session, state)
    email = email.strip().lower()
    identity = Identity(subject=f"dev:{email}", email=email, email_verified=True, name=name or None)
    try:
        user = signin.upsert_user(session, settings, identity, dev=True)
    except AppError as exc:
        return signin.fail_login(login, exc.code, exc.detail)
    return signin.finish_login(session, login, user)


@router.post(
    "/token",
    response_model=AuthTokenResponse,
    responses={400: {"model": ErrorResponse}, 403: {"model": ErrorResponse}},
)
def token(
    body: AuthTokenRequest, request: Request, session: SessionDep, settings: SettingsDep
) -> AuthTokenResponse:
    rate_limit("rate_limit_auth", f"ip:{client_ip(request, settings)}", request)
    secret, session_token, user = signin.exchange(
        session, settings, body.code, body.code_verifier, body.client_name
    )
    assert session_token.expires_at is not None
    return AuthTokenResponse(
        token=secret, expires_at=session_token.expires_at, user=user_out(session, user)
    )


@router.post("/logout", status_code=204, responses={400: {"model": ErrorResponse}})
def logout(session: SessionDep, principal: PrincipalDep) -> Response:
    if principal.kind != "session" or principal.token_id is None:
        raise AppError(400, "bad_request", "Only session tokens can be logged out")
    token = session.get(ApiToken, principal.token_id)
    if token is not None and token.revoked_at is None:
        token.revoked_at = utcnow()
        session.add(token)
        session.commit()
    return Response(status_code=204)


@router.delete("/account", status_code=204, responses={400: {"model": ErrorResponse}})
def delete_account(session: SessionDep, principal: PrincipalDep) -> Response:
    """Delete the signed-in user's account, links (and their clicks) and tokens."""
    if principal.kind != "session" or principal.user is None:
        raise AppError(400, "bad_request", "Sign in with your account to delete it")
    user_id = principal.user.id
    for link in session.exec(select(Link).where(Link.owner_id == user_id)).all():
        session.delete(link)
    session.exec(sql_delete(ApiToken).where(col(ApiToken.owner_id) == user_id))
    session.exec(sql_delete(LoginRequest).where(col(LoginRequest.user_id) == user_id))
    user = session.get(User, user_id)
    if user is not None:
        session.delete(user)
    session.commit()
    return Response(status_code=204)
