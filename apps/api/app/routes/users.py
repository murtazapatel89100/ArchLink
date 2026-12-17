from typing import Annotated

from fastapi import APIRouter, Depends, Response
from sqlalchemy import update
from sqlmodel import col, select

from app.db import SessionDep, utcnow
from app.deps import Principal, require_admin
from app.errors import AppError
from app.models import ApiToken, User
from app.schemas import ErrorResponse, UserOut
from app.services.users import user_out

router = APIRouter(prefix="/api/v1/users", tags=["users"])

Admin = Annotated[Principal, Depends(require_admin)]


@router.get("", response_model=list[UserOut])
def list_users(session: SessionDep, _: Admin) -> list[UserOut]:
    users = session.exec(select(User).order_by(col(User.created_at))).all()
    return [user_out(session, u, with_counts=True) for u in users]


def _get(session: SessionDep, user_id: str) -> User:
    user = session.get(User, user_id)
    if user is None:
        raise AppError(404, "user_not_found", "No such user")
    return user


@router.post("/{user_id}/disable", status_code=204, responses={404: {"model": ErrorResponse}})
def disable_user(user_id: str, session: SessionDep, principal: Admin) -> Response:
    user = _get(session, user_id)
    if principal.user is not None and principal.user.id == user.id:
        raise AppError(400, "bad_request", "You can't disable your own account")
    now = utcnow()
    user.disabled_at = user.disabled_at or now
    session.add(user)
    session.exec(  # revoke everything the user holds
        update(ApiToken)
        .where(col(ApiToken.owner_id) == user.id, col(ApiToken.revoked_at).is_(None))
        .values(revoked_at=now)
    )
    session.commit()
    return Response(status_code=204)


@router.post("/{user_id}/enable", status_code=204, responses={404: {"model": ErrorResponse}})
def enable_user(user_id: str, session: SessionDep, _: Admin) -> Response:
    user = _get(session, user_id)
    user.disabled_at = None
    session.add(user)
    session.commit()
    return Response(status_code=204)
