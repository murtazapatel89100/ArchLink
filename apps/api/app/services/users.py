from sqlalchemy import func
from sqlmodel import Session, select

from app.models import Link, User
from app.schemas import UserOut


def user_out(session: Session, user: User, *, with_counts: bool = False) -> UserOut:
    links_count = None
    if with_counts:
        links_count = session.exec(
            select(func.count()).select_from(Link).where(Link.owner_id == user.id)
        ).one()
    return UserOut(
        id=user.id,
        email=user.email,
        name=user.name,
        avatar_url=user.avatar_url,
        role=user.role,
        created_at=user.created_at,
        last_login_at=user.last_login_at,
        disabled=user.disabled_at is not None,
        links_count=links_count,
    )
