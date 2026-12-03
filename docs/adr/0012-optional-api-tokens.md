# 0012 — Optional scoped API tokens, stored hashed

- **Status:** Accepted
- **Date:** 2026-12-02

## Context
Handing the admin key to every script, CI job or laptop is risky: it can't be scoped, expired or revoked
individually. The maintainer asked for a token system that is optional.

## Decision
- Tokens: `alk_` + 32 base62 chars from a CSPRNG. Shown once at creation.
- Stored as SHA-256 hash + short display prefix; looked up by hash.
- Scopes: `links:read`, `links:write`, `stats:read`. Tokens can never manage tokens.
- Optional expiry; revocation sets `revoked_at` (row kept for audit). `last_used_at` updated ≤ 1/min.
- Created by the admin key (root-owned) or by a signed-in Google user (user-owned, limited to their data).
- `TOKENS_ENABLED=false` removes the feature entirely.

## Alternatives considered
- JWTs — can't be revoked without a denylist, which is a DB lookup anyway.
- bcrypt/argon2 hashing — unnecessary for high-entropy random secrets and prevents indexed lookup.

## Consequences
Every authenticated request does one indexed lookup on `api_tokens` unless it's the admin key.
