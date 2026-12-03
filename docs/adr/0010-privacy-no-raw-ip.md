# 0010 — Never store raw IP addresses

- **Status:** Accepted
- **Date:** 2026-12-02

## Context
Stats need country, device and referrer. Storing IPs and full user agents makes every instance hold
personal data (GDPR etc.).

## Decision
Per click store only: timestamp, country code, device class, referrer host. The IP is used in memory for
an optional GeoLite2 lookup and then discarded. Country comes first from configurable proxy headers
(`GEO_COUNTRY_HEADERS`), then GeoLite2 (`GEOIP_DB_PATH`), else `unknown`.

## Consequences
- No unique-visitor counts in v1 (would need a salted daily hash — possible later).
- Country accuracy depends on the host; FastAPI Cloud header support must be verified at deploy time.
