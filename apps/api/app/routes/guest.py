from fastapi import APIRouter, Request

from app.db import SessionDep
from app.deps import SettingsDep, client_ip, rate_limit
from app.errors import AppError
from app.schemas import ErrorResponse, GuestLinkCreate, GuestLinkOut
from app.services import links as svc

router = APIRouter(prefix="/api/v1/links", tags=["guest"])


@router.post(
    "/guest",
    status_code=201,
    response_model=GuestLinkOut,
    responses={404: {"model": ErrorResponse}, 429: {"model": ErrorResponse}},
    summary="Create a guest link (no sign-in; expires after 7 days; no stats)",
)
def create_guest_link(
    body: GuestLinkCreate, request: Request, session: SessionDep, settings: SettingsDep
) -> GuestLinkOut:
    if not settings.guest_links_enabled:
        raise AppError(404, "guest_links_disabled", "Guest links are disabled on this server")
    rate_limit("rate_limit_guest", f"ip:{client_ip(request, settings)}", request)
    link = svc.create_guest_link(session, settings, str(body.url))
    assert link.expires_at is not None
    return GuestLinkOut(
        code=link.code,
        short_url=svc.short_url(settings, link.code),
        target_url=link.target_url,
        created_at=link.created_at,
        expires_at=link.expires_at,
    )
