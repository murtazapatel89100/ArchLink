"""Per-link click statistics."""

from datetime import UTC, date, datetime, timedelta

from sqlalchemy import func
from sqlmodel import Session, col, select

from app.db import utcnow
from app.models import Click, Link
from app.schemas import (
    CountryClicks,
    DayClicks,
    DeviceClicks,
    LinkStats,
    ReferrerClicks,
    StatsOverview,
    StatsRange,
    TopLink,
)

TOP_N = 10


def _pct(part: int, whole: int) -> float:
    return round(part * 100 / whole, 1) if whole else 0.0


def link_stats(session: Session, link: Link, days: int) -> LinkStats:
    assert link.id is not None
    now = utcnow()
    start_day = now.date() - timedelta(days=days - 1)
    start = datetime.combine(start_day, datetime.min.time(), tzinfo=UTC)
    in_range = (Click.link_id == link.id, col(Click.ts) >= start)

    day_col = func.date(Click.ts)
    per_day_rows = session.exec(
        select(day_col, func.count()).where(*in_range).group_by(day_col)
    ).all()
    per_day: dict[date, int] = {}
    for raw_day, count in per_day_rows:
        day = raw_day if isinstance(raw_day, date) else date.fromisoformat(str(raw_day))
        per_day[day] = int(count)
    clicks_per_day = [
        DayClicks(
            date=start_day + timedelta(days=i), clicks=per_day.get(start_day + timedelta(days=i), 0)
        )
        for i in range(days)
    ]
    range_total = sum(d.clicks for d in clicks_per_day)

    def grouped(column: object, limit: int | None) -> list[tuple[str, int]]:
        count = func.count()
        stmt = select(column, count).where(*in_range).group_by(column).order_by(count.desc())  # type: ignore[call-overload]
        if limit:
            stmt = stmt.limit(limit)
        return [(str(name), int(n)) for name, n in session.exec(stmt).all()]

    return LinkStats(
        code=link.code,
        total_clicks=link.click_count,
        clicks_in_range=range_total,
        range=StatsRange(from_=start, to=now, days=days),
        clicks_per_day=clicks_per_day,
        top_countries=[
            CountryClicks(country=c, clicks=n, percentage=_pct(n, range_total))
            for c, n in grouped(Click.country, TOP_N)
        ],
        devices=[
            DeviceClicks(device=d, clicks=n, percentage=_pct(n, range_total))
            for d, n in grouped(Click.device, None)
        ],
        top_referrers=[
            ReferrerClicks(referrer=r, clicks=n, percentage=_pct(n, range_total))
            for r, n in grouped(Click.referrer, TOP_N)
        ],
    )


SPARKLINE_DAYS = 14


def _window(days: int) -> tuple[date, datetime]:
    start_day = utcnow().date() - timedelta(days=days - 1)
    return start_day, datetime.combine(start_day, datetime.min.time(), tzinfo=UTC)


def _as_date(raw: object) -> date:
    return raw if isinstance(raw, date) else date.fromisoformat(str(raw))


def sparklines(session: Session, link_ids: list[int]) -> dict[int, list[int]]:
    """Clicks per day for the last 14 days, for many links in one query."""
    if not link_ids:
        return {}
    start_day, start = _window(SPARKLINE_DAYS)
    day_col = func.date(Click.ts)
    rows = session.exec(
        select(Click.link_id, day_col, func.count())
        .where(col(Click.link_id).in_(link_ids), col(Click.ts) >= start)
        .group_by(col(Click.link_id), day_col)
    ).all()
    series = {link_id: [0] * SPARKLINE_DAYS for link_id in link_ids}
    for link_id, raw_day, count in rows:
        index = (_as_date(raw_day) - start_day).days
        if 0 <= index < SPARKLINE_DAYS:
            series[link_id][index] = int(count)
    return series


def overview(
    session: Session, visible: list[Link], public_base_url: str, days: int
) -> StatsOverview:
    start_day, start = _window(days)
    now = utcnow()
    ids = [link.id for link in visible if link.id is not None]
    per_day: dict[date, int] = {}
    per_link: list[tuple[int, int]] = []
    if ids:
        day_col = func.date(Click.ts)
        for raw_day, day_clicks in session.exec(
            select(day_col, func.count())
            .where(col(Click.link_id).in_(ids), col(Click.ts) >= start)
            .group_by(day_col)
        ).all():
            per_day[_as_date(raw_day)] = int(day_clicks)
        count = func.count()
        per_link = [
            (int(link_id), int(n))
            for link_id, n in session.exec(
                select(Click.link_id, count)
                .where(col(Click.link_id).in_(ids), col(Click.ts) >= start)
                .group_by(col(Click.link_id))
                .order_by(count.desc())
                .limit(5)
            ).all()
        ]
    by_id = {link.id: link for link in visible}
    clicks_per_day = [
        DayClicks(
            date=start_day + timedelta(days=i), clicks=per_day.get(start_day + timedelta(days=i), 0)
        )
        for i in range(days)
    ]
    return StatsOverview(
        links=len(visible),
        total_clicks=sum(link.click_count for link in visible),
        clicks_in_range=sum(d.clicks for d in clicks_per_day),
        range=StatsRange(from_=start, to=now, days=days),
        clicks_per_day=clicks_per_day,
        top_links=[
            TopLink(
                code=by_id[link_id].code,
                short_url=f"{public_base_url}/{by_id[link_id].code}",
                target_url=by_id[link_id].target_url,
                clicks=n,
            )
            for link_id, n in per_link
        ],
    )
