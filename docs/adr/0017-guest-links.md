# 0017 — Guest links without sign-in

- **Status:** Accepted
- **Date:** 2026-12-17

## Context
The hosted web app lets anyone shorten a link without an account. The original API required a
credential for every create call.

## Decision
- `POST /api/v1/links/guest` is public, rate-limited per client IP (`RATE_LIMIT_GUEST`), and can be
  turned off with `GUEST_LINKS_ENABLED=false`.
- Guest links always get a random code and `expires_at = now + GUEST_LINK_TTL_DAYS` (default 7). Custom
  aliases and expiry are ignored.
- Guest links have no owner (`links.is_guest = true`), so stats are visible to admins only — guests see
  no analytics.
- The same target validation as regular links applies (http/https, `BLOCKED_DOMAINS`, no self-links).

## Consequences
- Anonymous creation is an abuse vector; rate limits, the domain blocklist and the short lifetime limit
  the damage, and operators can disable it.
- Expired guest links answer `410` like any expired link; a cleanup job can delete them later.
