# 0004 — Auth: admin key + optional tokens + optional Google users

- **Status:** Accepted
- **Date:** 2026-12-02

## Context
The brief asked for a single `X-API-Key` from an env var. The maintainer additionally wants a token system
("not a must, optional") and the choice of logging in with a **token or Google**. Self-hosters running a
personal instance should not be forced to set up OAuth.

## Decision
Three credential types, resolved into one `Principal` by a single dependency:

1. **Admin key** (`ARCHLINK_API_KEY`) — always present, root access, bootstrap.
2. **API tokens** (`alk_…`) — optional (`TOKENS_ENABLED`), scoped, expiring, revocable ([0012](0012-optional-api-tokens.md)).
3. **Google session tokens** (`als_…`) — optional, only when `GOOGLE_CLIENT_ID/SECRET` are set ([0013](0013-google-sign-in-api-broker.md)).

With Google enabled, users get roles: `admin` (via `ADMIN_EMAILS`) sees everything; `member` sees only
their own links and tokens. Sign-in is allowlist-only and fails closed.

Both `X-API-Key` and `Authorization: Bearer` are accepted for every credential type.

## Alternatives considered
- **Admin key only** — matches the brief but can't share an instance or give a CI job limited rights.
- **Full username/password accounts** — password storage, reset flows, email delivery: too much for v1.
- **Auth.js in the web app only** — would leave CLI and desktop without Google login.

## Consequences
- Zero-config deployments still work with only the admin key.
- `owner_id` on links and per-user filtering must be enforced in the service layer and covered by tests.
- Members get `404` (not `403`) on others' links so codes aren't disclosed.
