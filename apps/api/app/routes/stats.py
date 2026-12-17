from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.db import SessionDep
from app.deps import Principal, SettingsDep, require_scope
from app.schemas import ErrorResponse, LinkStats, StatsOverview
from app.services.links import visible_link, visible_links
from app.services.stats import link_stats, overview

router = APIRouter(prefix="/api/v1/links", tags=["stats"])


@router.get("/{code}/stats", response_model=LinkStats, responses={404: {"model": ErrorResponse}})
def get_stats(
    code: str,
    session: SessionDep,
    principal: Annotated[Principal, Depends(require_scope("stats:read"))],
    days: Annotated[int, Query(ge=1, le=365)] = 30,
) -> LinkStats:
    return link_stats(session, visible_link(session, principal, code), days)


overview_router = APIRouter(prefix="/api/v1/stats", tags=["stats"])


@overview_router.get("/overview", response_model=StatsOverview)
def stats_overview(
    session: SessionDep,
    settings: SettingsDep,
    principal: Annotated[Principal, Depends(require_scope("stats:read"))],
    days: Annotated[int, Query(ge=1, le=365)] = 30,
) -> StatsOverview:
    return overview(session, visible_links(session, principal), settings.public_base_url, days)
