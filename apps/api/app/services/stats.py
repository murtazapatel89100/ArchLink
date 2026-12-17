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
    StatsRange,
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
