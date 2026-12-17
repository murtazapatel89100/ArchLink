"""Record clicks after the redirect response has been sent (ADR-0008)."""

import logging
from urllib.parse import urlsplit

from sqlalchemy import Engine, update
from sqlmodel import Session, col

from app.models import Click, Link
from app.services.geo import country_for
from app.services.useragent import device_for

log = logging.getLogger("archlink.clicks")

# Only these request headers are kept for the background task.
SNAPSHOT_HEADERS = ("user-agent", "referer")


def referrer_host(referer: str | None, own_host: str) -> str:
    if not referer:
        return "direct"
    host = (urlsplit(referer).hostname or "").lower().removeprefix("www.")
    if not host or host == own_host:
        return "direct"
    return host[:255]


def snapshot(headers: dict[str, str], geo_headers: list[str]) -> dict[str, str]:
    keep = {*SNAPSHOT_HEADERS, *(h.lower() for h in geo_headers)}
    return {k.lower(): v for k, v in headers.items() if k.lower() in keep}


def log_click(
    engine: Engine,
    link_id: int,
    headers: dict[str, str],
    client_ip: str | None,
    *,
    own_host: str,
    geo_headers: list[str],
    geoip_db_path: str | None,
) -> None:
    """Persist one click. Runs in a background task with its own session."""
    try:
        click = Click(
            link_id=link_id,
            country=country_for(headers, geo_headers, client_ip, geoip_db_path),
            device=device_for(headers.get("user-agent")),
            referrer=referrer_host(headers.get("referer"), own_host),
        )
        with Session(engine) as session:
            session.add(click)
            session.exec(
                update(Link)
                .where(col(Link.id) == link_id)
                .values(click_count=col(Link.click_count) + 1)
            )
            session.commit()
    except Exception:  # analytics must never break redirects
        log.exception("Failed to record click for link %s", link_id)
