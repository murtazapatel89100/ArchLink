# 0002 — Management API under `/api/v1`, redirects at `/{code}`

- **Status:** Accepted
- **Date:** 2026-12-02

## Context
The original brief placed `GET /links` and `GET /{code}` at the same level, so `links` would be ambiguous
as a short code, and every future top-level route would steal a potential alias.

## Decision
- Management endpoints: `/api/v1/...`.
- Public redirect: `/{code}` at the root for the shortest possible URLs.
- `/{code}` is registered last; a reserved-alias list (`api`, `docs`, `health`, `auth`, …) prevents shadowing.

## Alternatives considered
- Redirects under `/r/{code}` — longer short links, defeats the purpose.
- Unversioned `/links` — no clean path for breaking changes.

## Consequences
Breaking API changes go to `/api/v2` while `/api/v1` keeps working for older desktop/CLI builds.
