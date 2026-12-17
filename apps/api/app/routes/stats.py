from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.db import SessionDep
from app.deps import Principal, require_scope
from app.schemas import ErrorResponse, LinkStats
from app.services.links import visible_link
from app.services.stats import link_stats

router = APIRouter(prefix="/api/v1/links", tags=["stats"])


@router.get("/{code}/stats", response_model=LinkStats, responses={404: {"model": ErrorResponse}})
def get_stats(
    code: str,
    session: SessionDep,
    principal: Annotated[Principal, Depends(require_scope("stats:read"))],
    days: Annotated[int, Query(ge=1, le=365)] = 30,
) -> LinkStats:
    return link_stats(session, visible_link(session, principal, code), days)
