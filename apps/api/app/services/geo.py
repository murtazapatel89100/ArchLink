"""Country lookup: trusted proxy headers first, then an optional GeoLite2 database (ADR-0010).

The client IP is only used here, in memory, and never stored.
"""

from functools import lru_cache
from typing import Any

UNKNOWN = "unknown"
_IGNORED = {"XX", "T1", "ZZ"}


@lru_cache
def _reader(path: str) -> Any:
    import geoip2.database

    return geoip2.database.Reader(path)


def country_for(
    headers: dict[str, str], header_names: list[str], ip: str | None, db_path: str | None
) -> str:
    for name in header_names:
        value = headers.get(name.lower(), "").strip().upper()
        if len(value) == 2 and value.isalpha() and value not in _IGNORED:
            return value
    if db_path and ip:
        try:
            code = _reader(db_path).country(ip).country.iso_code
        except Exception:
            return UNKNOWN
        if code:
            return str(code).upper()
    return UNKNOWN
