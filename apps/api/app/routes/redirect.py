from fastapi import APIRouter, BackgroundTasks, Request
from fastapi.responses import RedirectResponse, Response
from sqlmodel import select

from app.db import SessionDep
from app.deps import SettingsDep, client_ip
from app.errors import AppError
from app.models import Link
from app.services.clicks import log_click, snapshot
from app.services.links import is_expired

router = APIRouter(tags=["redirect"])

NO_STORE = {"Cache-Control": "no-store"}


@router.get("/", include_in_schema=False)
def root(settings: SettingsDep) -> Response:
    if settings.root_redirect_url:
        return RedirectResponse(settings.root_redirect_url, status_code=302)
    raise AppError(404, "not_found", "Nothing here — try /docs")


def _resolve(session: SessionDep, code: str) -> Link:
    link = session.exec(select(Link).where(Link.code == code)).first()
    if link is None:
        raise AppError(404, "link_not_found", f"No link with code '{code}'", headers=NO_STORE)
    if is_expired(link):
        raise AppError(410, "link_expired", "This link has expired", headers=NO_STORE)
    return link


@router.head("/{code}", include_in_schema=False)
@router.get(
    "/{code}",
    status_code=307,
    response_class=RedirectResponse,
    responses={307: {"description": "Redirect to the target URL"}, 404: {}, 410: {}},
    summary="Follow a short link (HEAD is supported and never counted)",
    operation_id="follow_short_link",
)
def follow(
    code: str,
    request: Request,
    background: BackgroundTasks,
    session: SessionDep,
    settings: SettingsDep,
) -> Response:
    link = _resolve(session, code)
    if request.method == "GET":  # HEAD (link previews, `archlink expand`) is never counted
        assert link.id is not None
        background.add_task(
            log_click,
            request.app.state.engine,
            link.id,
            snapshot(dict(request.headers), settings.geo_country_headers),
            client_ip(request, settings),
            own_host=request.url.hostname or "",
            geo_headers=settings.geo_country_headers,
            geoip_db_path=settings.geoip_db_path,
        )
    return RedirectResponse(link.target_url, status_code=307, headers=NO_STORE)
