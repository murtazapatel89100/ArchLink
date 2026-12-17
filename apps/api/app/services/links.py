"""Link creation, lookup and listing with ownership rules (docs/api.md → Users and ownership)."""

import math
from datetime import datetime, timedelta
from urllib.parse import urlsplit

from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, col, select

from app.config import Settings
from app.db import utcnow
from app.deps import Principal
from app.errors import AppError
from app.models import Link, User
from app.schemas import LinkOut, LinkPage, OwnerOut
from app.services import shortcode

MAX_CODE_ATTEMPTS = 5


def short_url(settings: Settings, code: str) -> str:
    return f"{settings.public_base_url}/{code}"


def is_expired(link: Link, now: datetime | None = None) -> bool:
    return link.expires_at is not None and link.expires_at <= (now or utcnow())


def to_out(link: Link, settings: Settings, owner: User | None = None) -> LinkOut:
    return LinkOut(
        code=link.code,
        short_url=short_url(settings, link.code),
        target_url=link.target_url,
        is_custom=link.is_custom,
        is_guest=link.is_guest,
        created_at=link.created_at,
        expires_at=link.expires_at,
        is_expired=is_expired(link),
        click_count=link.click_count,
        owner=OwnerOut(id=owner.id, email=owner.email) if owner else None,
    )


def _check_target(settings: Settings, url: str) -> None:
    host = (urlsplit(url).hostname or "").lower()
    own = (urlsplit(settings.public_base_url).hostname or "").lower()
    if host == own:
        raise AppError(422, "validation_error", "Links can't point back to this shortener")
    for blocked in settings.blocked_domains:
        b = blocked.lower()
        if host == b or host.endswith(f".{b}"):
            raise AppError(422, "domain_blocked", f"Links to {blocked} are not allowed")


def _insert(session: Session, link: Link, settings: Settings, custom: bool) -> Link:
    for _ in range(MAX_CODE_ATTEMPTS):
        if not custom:
            link.code = shortcode.generate(settings.shortcode_length)
        session.add(link)
        try:
            session.commit()
        except IntegrityError:
            session.rollback()
            if custom:
                raise AppError(
                    409, "alias_taken", f"Alias '{link.code}' is already taken"
                ) from None
            continue
        session.refresh(link)
        return link
    raise AppError(503, "code_space_exhausted", "Could not allocate a short code, try again")


def create_link(
    session: Session,
    settings: Settings,
    principal: Principal,
    url: str,
    alias: str | None,
    expires_at: datetime | None,
) -> Link:
    _check_target(settings, url)
    if alias is not None:
        problem = shortcode.alias_problem(alias)
        if problem:
            code = "alias_reserved" if "reserved" in problem else "validation_error"
            raise AppError(422, code, problem)
    if expires_at is not None:
        expires_at = expires_at if expires_at.tzinfo else expires_at.replace(tzinfo=utcnow().tzinfo)
        if expires_at <= utcnow():
            raise AppError(422, "validation_error", "expires_at must be in the future")

    link = Link(
        code=alias or "",
        target_url=url,
        is_custom=alias is not None,
        owner_id=principal.user.id if principal.user else None,
        expires_at=expires_at,
    )
    return _insert(session, link, settings, custom=alias is not None)


def create_guest_link(session: Session, settings: Settings, url: str) -> Link:
    _check_target(settings, url)
    now = utcnow()
    link = Link(
        code="",
        target_url=url,
        is_guest=True,
        created_at=now,
        expires_at=now + timedelta(days=settings.guest_link_ttl_days),
    )
    return _insert(session, link, settings, custom=False)


def visible_link(session: Session, principal: Principal, code: str) -> Link:
    """The link with `code` if this principal may see it; 404 otherwise (never 403, ADR-0004)."""
    link = session.exec(select(Link).where(Link.code == code)).first()
    if link is None:
        raise AppError(404, "link_not_found", f"No link with code '{code}'")
    if principal.is_admin:
        return link
    if principal.user is None or link.owner_id != principal.user.id:
        raise AppError(404, "link_not_found", f"No link with code '{code}'")
    return link


def list_links(
    session: Session,
    settings: Settings,
    principal: Principal,
    *,
    page: int,
    size: int,
    q: str | None,
    include_expired: bool,
    owner: str | None,
    include_sparkline: bool = False,
) -> LinkPage:
    stmt = select(Link)
    if not principal.is_admin or owner == "me":
        stmt = stmt.where(Link.owner_id == (principal.user.id if principal.user else None))
    elif owner:
        stmt = stmt.where(Link.owner_id == owner)
    if q:
        pattern = f"%{q.lower()}%"
        stmt = stmt.where(
            or_(func.lower(Link.code).like(pattern), func.lower(Link.target_url).like(pattern))
        )
    if not include_expired:
        stmt = stmt.where(or_(col(Link.expires_at).is_(None), col(Link.expires_at) > utcnow()))

    total = session.exec(select(func.count()).select_from(stmt.subquery())).one()
    rows = session.exec(
        stmt.order_by(col(Link.created_at).desc(), col(Link.id).desc())
        .offset((page - 1) * size)
        .limit(size)
    ).all()

    owner_ids = {link.owner_id for link in rows if link.owner_id}
    owners = (
        {u.id: u for u in session.exec(select(User).where(col(User.id).in_(owner_ids))).all()}
        if owner_ids
        else {}
    )
    items = [to_out(link, settings, owners.get(link.owner_id or "")) for link in rows]
    if include_sparkline:
        from app.services.stats import sparklines

        series = sparklines(session, [link.id for link in rows if link.id is not None])
        for item, link in zip(items, rows, strict=True):
            item.sparkline = series.get(link.id or 0)
    return LinkPage(
        items=items,
        total=total,
        page=page,
        size=size,
        pages=max(1, math.ceil(total / size)),
    )


def visible_links(session: Session, principal: Principal) -> list[Link]:
    stmt = select(Link)
    if not principal.is_admin:
        stmt = stmt.where(Link.owner_id == (principal.user.id if principal.user else None))
    return list(session.exec(stmt).all())
