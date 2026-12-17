from typing import Annotated

from fastapi import APIRouter, Depends, Query, Request, Response

from app.db import SessionDep
from app.deps import Principal, SettingsDep, rate_limit, require_scope
from app.models import User
from app.schemas import ErrorResponse, LinkCreate, LinkOut, LinkPage
from app.services import links as svc

router = APIRouter(prefix="/api/v1/links", tags=["links"])

Reader = Annotated[Principal, Depends(require_scope("links:read"))]
Writer = Annotated[Principal, Depends(require_scope("links:write"))]


@router.post(
    "",
    status_code=201,
    response_model=LinkOut,
    responses={409: {"model": ErrorResponse}, 422: {"model": ErrorResponse}},
)
def create_link(
    body: LinkCreate,
    request: Request,
    response: Response,
    session: SessionDep,
    settings: SettingsDep,
    principal: Writer,
) -> LinkOut:
    rate_limit("rate_limit_create", principal.rate_key, request)
    link = svc.create_link(session, settings, principal, str(body.url), body.alias, body.expires_at)
    response.headers["Location"] = f"/api/v1/links/{link.code}"
    return svc.to_out(link, settings, principal.user)


@router.get("", response_model=LinkPage)
def list_links(
    session: SessionDep,
    settings: SettingsDep,
    principal: Reader,
    page: Annotated[int, Query(ge=1)] = 1,
    size: Annotated[int, Query(ge=1, le=100)] = 20,
    q: Annotated[str | None, Query(max_length=200)] = None,
    include_expired: bool = True,
    owner: Annotated[str | None, Query(description="Admins only: 'me' or a user id")] = None,
    include_sparkline: Annotated[
        bool, Query(description="Add 14-day click counts per link")
    ] = False,
) -> LinkPage:
    return svc.list_links(
        session,
        settings,
        principal,
        page=page,
        size=size,
        q=q,
        include_expired=include_expired,
        owner=owner,
        include_sparkline=include_sparkline,
    )


@router.get("/{code}", response_model=LinkOut, responses={404: {"model": ErrorResponse}})
def get_link(code: str, session: SessionDep, settings: SettingsDep, principal: Reader) -> LinkOut:
    link = svc.visible_link(session, principal, code)
    owner = session.get(User, link.owner_id) if link.owner_id else None
    return svc.to_out(link, settings, owner)


@router.delete("/{code}", status_code=204, responses={404: {"model": ErrorResponse}})
def delete_link(code: str, session: SessionDep, principal: Writer) -> Response:
    link = svc.visible_link(session, principal, code)
    session.delete(link)
    session.commit()
    return Response(status_code=204)
