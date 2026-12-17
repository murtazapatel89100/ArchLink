# API Specification — v1

Base URL examples: `http://localhost:8000` (dev), `https://go.example.com` (prod).
Interactive docs are served by the API at `/docs` (Swagger UI) and `/redoc`; the raw schema at `/openapi.json`.

## Conventions

- JSON in, JSON out (`Content-Type: application/json`), except redirects and the OAuth browser endpoints.
- Timestamps are UTC ISO-8601 (`2026-12-02T18:10:00Z`). Naive datetimes sent by clients are treated as UTC.
- Management endpoints live under `/api/v1`. The public redirect is at the root: `/{code}`.

## Authentication

ArchLink has three kinds of credential. Only the admin key is mandatory; the other two are **optional
features** that a self-hoster can leave off. See [ADR-0004](adr/0004-auth-model.md).

| Credential | Prefix | Obtained by | Acts as |
|---|---|---|---|
| **Admin key** | none | `ARCHLINK_API_KEY` env var | Root: full access to everything |
| **API token** *(optional)* | `alk_` | `POST /api/v1/tokens` | Its owner (or root if created with the admin key), limited to its scopes |
| **Session token** *(optional, Google)* | `als_` | Google sign-in → `POST /api/v1/auth/token` | The signed-in user, all scopes |

Send any credential in **either** header:

```
Authorization: Bearer <credential>
X-API-Key: <credential>
```

Missing / invalid / expired / revoked → `401`. Valid but not allowed → `403`.

### Users and ownership

Users exist only when Google sign-in is enabled.

| Role | How assigned | Sees / manages |
|---|---|---|
| `admin` | Email listed in `ADMIN_EMAILS`, or the admin key itself | All links, all tokens, all users |
| `member` | Any other allowed Google account | Only links and tokens they own |

Links created with the admin key (or a token it created) have no owner and are visible only to admins.
Accessing another user's link as a member returns `404` (not `403`) to avoid leaking which codes exist.

### Scopes (API tokens)

| Scope | Grants |
|---|---|
| `links:read` | list / get links |
| `links:write` | create / delete links |
| `stats:read` | link stats |

Token management (`/api/v1/tokens`) requires a **session token or the admin key** — a token can never
create other tokens. Session tokens and the admin key implicitly hold all scopes.

## Google sign-in (optional)

Enabled when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set; otherwise the endpoints below return
`404` with code `google_auth_disabled`. The API is the only party that talks to Google; clients use an
**authorization-code + PKCE** exchange with the API ([ADR-0013](adr/0013-google-sign-in-api-broker.md)).

```
client                      API                                  Google
  │ 1. create verifier+challenge, state
  │──GET /auth/google/start?redirect_uri&code_challenge&state──▶│
  │                           │ 2. store login request, redirect ──▶ consent screen
  │                           │◀── 3. /auth/google/callback?code ───│
  │                           │ 4. exchange code, verify id_token, check allowlist, upsert user
  │◀─ 5. 302 redirect_uri?code=<one-time>&state ─│
  │──POST /auth/token {code, code_verifier}─────▶│ 6. verify PKCE (S256)
  │◀──────── {token: "als_…", expires_at, user} ─│
```

**Allowed `redirect_uri` values:** `http://127.0.0.1:<any port>/…` and `http://localhost:<any port>/…`
(CLI / desktop loopback), the literal `oob` (headless CLI: the callback page displays the one-time code to
copy), and any URI listed in `AUTH_REDIRECT_URIS` (the web dashboard callback).

**Who may sign in:** emails in `AUTH_ALLOWED_EMAILS` or domains in `AUTH_ALLOWED_DOMAINS`. If both are
empty, **nobody** can sign in (fail closed). Google's `email_verified` must be true.

## Rate limiting

`POST /api/v1/links` is limited per credential (falls back to client IP) — default `20/minute`
(`RATE_LIMIT_CREATE`). `/api/v1/auth/*` is limited to `10/minute` per IP. Exceeding a limit returns `429`
with `Retry-After` and `X-RateLimit-*` headers.

## Errors

All errors share one shape:

```json
{ "detail": "Alias 'docs' is already taken", "code": "alias_taken" }
```

Validation errors (422) add field-level details:

```json
{
  "detail": "Request validation failed",
  "code": "validation_error",
  "errors": [{ "field": "url", "message": "URL scheme must be http or https" }]
}
```

| Status | `code` values | When |
|---|---|---|
| 400 | `bad_request`, `invalid_redirect_uri`, `invalid_grant` | Malformed request; bad OAuth redirect / code / verifier |
| 401 | `unauthorized` | No / bad / expired / revoked credential |
| 403 | `forbidden`, `email_not_allowed` | Not permitted; Google account not on allowlist |
| 404 | `link_not_found`, `token_not_found`, `user_not_found`, `google_auth_disabled`, `tokens_disabled`, `guest_links_disabled`, `not_found` | |
| 409 | `alias_taken` | Custom alias already used |
| 410 | `link_expired` | Link exists but `expires_at` has passed |
| 422 | `validation_error`, `alias_reserved`, `domain_blocked` | Bad input |
| 429 | `rate_limited` | Too many requests |
| 500 | `internal_error` | Unexpected; details logged, not returned |
| 502 | `google_unavailable` | Google token exchange failed |
| 503 | `code_space_exhausted` | No free code after retries (should never happen) |

## Schemas

### `LinkCreate` (request)

| Field | Type | Required | Rules |
|---|---|---|---|
| `url` | string | yes | `http`/`https` only, ≤ 2048 chars, must have a host, host not in `BLOCKED_DOMAINS` |
| `alias` | string | no | `^[A-Za-z0-9_-]{3,32}$`, not reserved, case-sensitive |
| `expires_at` | datetime | no | must be in the future |

Reserved aliases: `api`, `docs`, `redoc`, `openapi.json`, `health`, `favicon.ico`, `robots.txt`,
`static`, `assets`, `admin`, `login`, `logout`, `auth`, `guest`, `dashboard`.

### `LinkOut`

```json
{
  "code": "aB3xY9k",
  "short_url": "https://go.example.com/aB3xY9k",
  "target_url": "https://example.com/some/very/long/path",
  "is_custom": false,
  "created_at": "2026-12-02T18:10:00Z",
  "expires_at": null,
  "is_expired": false,
  "click_count": 42,
  "is_guest": false,
  "owner": { "id": "uuid", "email": "me@example.com" }
}
```

`short_url` = `PUBLIC_BASE_URL` + `/` + `code`. `owner` is `null` for admin-created links.

### `LinkPage`

```json
{ "items": [LinkOut], "total": 137, "page": 1, "size": 20, "pages": 7 }
```

### `LinkStats`

```json
{
  "code": "aB3xY9k",
  "total_clicks": 42,
  "clicks_in_range": 42,
  "range": { "from": "2026-11-03T00:00:00Z", "to": "2026-12-02T18:10:00Z", "days": 30 },
  "clicks_per_day": [{ "date": "2026-12-01", "clicks": 10 }, { "date": "2026-12-02", "clicks": 32 }],
  "top_countries":  [{ "country": "IN", "clicks": 20, "percentage": 47.6 }, { "country": "unknown", "clicks": 7, "percentage": 16.7 }],
  "devices":        [{ "device": "mobile", "clicks": 25, "percentage": 59.5 }, { "device": "desktop", "clicks": 15, "percentage": 35.7 }],
  "top_referrers":  [{ "referrer": "twitter.com", "clicks": 18, "percentage": 42.9 }, { "referrer": "direct", "clicks": 24, "percentage": 57.1 }]
}
```

- `total_clicks` is all-time; `clicks_in_range` and the four breakdowns cover `range`.
- `percentage` is relative to `clicks_in_range`.
- `clicks_per_day` includes zero-filled days within the range.
- `country` is ISO-3166 alpha-2 or `unknown`. `device` ∈ `mobile | tablet | desktop | bot | unknown`.
- `referrer` is the referring host (no path/query) or `direct`.

### `UserOut`

```json
{ "id": "uuid", "email": "me@example.com", "name": "Me", "avatar_url": "https://…", "role": "member",
  "created_at": "2026-12-02T18:10:00Z", "last_login_at": "2026-12-02T18:10:00Z" }
```

### `AuthInfo` (`GET /api/v1/auth/me`)

```json
{ "kind": "session", "user": UserOut, "scopes": ["links:read", "links:write", "stats:read"],
  "is_admin": false, "expires_at": "2027-01-01T18:10:00Z",
  "features": { "tokens": true, "google": true } }
```

`kind` ∈ `admin_key | token | session`; `user` is `null` for the admin key and admin-key-created tokens.

### `TokenCreate` / `TokenOut` / `TokenCreated`

```json
// request
{ "name": "laptop-cli", "scopes": ["links:read", "links:write", "stats:read"], "expires_at": "2027-06-01T00:00:00Z" }

// TokenOut
{ "id": "uuid", "name": "laptop-cli", "prefix": "alk_Xr4pQ2", "scopes": ["links:read", "links:write", "stats:read"],
  "owner": { "id": "uuid", "email": "me@example.com" },
  "created_at": "…", "expires_at": "…", "last_used_at": null, "revoked": false }

// TokenCreated = TokenOut + secret, returned ONCE
{ "...": "...", "token": "alk_Xr4pQ2…" }
```

### `AuthTokenRequest` / `AuthTokenResponse`

```json
{ "code": "one-time-code", "code_verifier": "43–128 char PKCE verifier", "client_name": "archlink-cli on laptop" }
{ "token": "als_…", "expires_at": "2027-01-01T18:10:00Z", "user": UserOut }
```

## Endpoints

### Guest links (public, no sign-in)

| Method & path | Auth | Success | Errors |
|---|---|---|---|
| `POST /api/v1/links/guest` | none — rate-limited per IP (`RATE_LIMIT_GUEST`) | `201` `GuestLinkOut` | 404 `guest_links_disabled`, 422, 429 |

Body: `{"url": "https://…"}` (aliases and expiry are ignored). The link always gets a random code and
`expires_at = now + GUEST_LINK_TTL_DAYS` (default 7). Guest links have no owner, so their stats are never
exposed to anyone but admins ([ADR-0017](adr/0017-guest-links.md)).

```json
{ "code": "Xr4pQ2a", "short_url": "https://go.example.com/Xr4pQ2a", "target_url": "https://…",
  "created_at": "2026-12-17T10:00:00Z", "expires_at": "2026-12-24T10:00:00Z" }
```

### Links

| Method & path | Scope | Success | Errors |
|---|---|---|---|
| `POST /api/v1/links` | `links:write` | `201` `LinkOut`, `Location` header | 401 403 409 422 429 |
| `GET /api/v1/links?page&size&q&include_expired&owner` | `links:read` | `200` `LinkPage` | 401 403 |
| `GET /api/v1/links/{code}` | `links:read` | `200` `LinkOut` | 404 |
| `DELETE /api/v1/links/{code}` | `links:write` | `204` (link + clicks removed) | 404 |
| `GET /api/v1/links/{code}/stats?days` | `stats:read` | `200` `LinkStats` | 404 |

List query: `page` ≥ 1 (default 1), `size` 1–100 (default 20), `q` substring on code/target,
`include_expired` (default `true`), `owner` (admins only: `me`, a user id, or omitted for all),
`include_sparkline` (default `false`; adds `sparkline`: clicks per day for the last 14 days).
Sorted by `created_at` desc. Stats `days`: 1–365, default 30.

```bash
curl -X POST http://localhost:8000/api/v1/links \
  -H "Authorization: Bearer $ARCHLINK_TOKEN" -H "Content-Type: application/json" \
  -d '{"url":"https://example.com/long","alias":"promo","expires_at":"2027-01-01T00:00:00Z"}'
```

### Overview stats

| Method & path | Scope | Success |
|---|---|---|
| `GET /api/v1/stats/overview?days` | `stats:read` | `200` `StatsOverview` — `links`, `total_clicks`, `clicks_in_range`, `range`, `clicks_per_day`, `top_links` (top 5 in range) across every link you can see |

### Auth

| Method & path | Auth | Description |
|---|---|---|
| `GET /api/v1/auth/me` | any credential | `200` `AuthInfo` — used by every client to validate a login |
| `GET /api/v1/auth/features` | public | `200` `{"tokens": bool, "google": bool, "guest_links": bool, "dev_login": bool}` — lets clients show the right options |
| `GET /api/v1/auth/google/start` | public (browser) | Query: `redirect_uri`, `code_challenge`, `code_challenge_method=S256`, `state`, optional `provider=google\|dev`. `302` to Google (or to the dev sign-in page) |
| `GET /api/v1/auth/google/callback` | public (browser, from Google) | `302` to client `redirect_uri?code&state`, or an HTML page showing the code for `oob` |
| `POST /api/v1/auth/token` | public | `AuthTokenRequest` → `200` `AuthTokenResponse` · `400 invalid_grant` |
| `POST /api/v1/auth/logout` | session token | Revokes the current session · `204` |
| `DELETE /api/v1/auth/account` | session token | Deletes your account, links (with clicks) and tokens · `204`. Admin key / API tokens → `400` |

One-time codes live 60 s and are single-use; pending login requests expire after 10 min.

**Development sign-in.** With `AUTH_DEV_LOGIN=true` and `ENVIRONMENT=development` (or `test`), `start`
can send the browser to `GET /api/v1/auth/dev` instead of Google: a local page where you type any email.
Submitting it (`POST /api/v1/auth/dev`) completes the same flow — one-time code, PKCE exchange, `als_`
token — so web, desktop and CLI sign-in can be developed and tested without a Google client. It is
refused in production. The allowlist still applies when it's set; an empty allowlist admits anyone.

### Tokens (optional — `TOKENS_ENABLED`)

| Method & path | Auth | Description |
|---|---|---|
| `POST /api/v1/tokens` | session or admin key | `TokenCreate` → `201` `TokenCreated` |
| `GET /api/v1/tokens` | session or admin key | `200` `TokenOut[]` — own tokens; admins see all |
| `DELETE /api/v1/tokens/{id}` | session or admin key | Revoke (kept for audit) · `204` · `404` |

Session tokens are not listed here; a user's active sessions are managed under `/api/v1/auth/sessions`
(post-v1).

### Users (admin only, Google enabled)

| Method & path | Description |
|---|---|
| `GET /api/v1/users` | `200` `UserOut[]` (with `links_count`) |
| `POST /api/v1/users/{id}/disable` | Disable a user and revoke all their tokens · `204` |
| `POST /api/v1/users/{id}/enable` | `204` |

### Health & redirect

| Method & path | Description |
|---|---|
| `GET /health` | `200` `{"status":"ok","version":"0.1.0","database":"ok"}`; `503` if DB unreachable |
| `GET /{code}` | `307` to target with `Cache-Control: no-store`, click logged after response · `410 link_expired` · `404 link_not_found` |
| `HEAD /{code}` | Same status/`Location`, **no click logged** (previews, `archlink expand`) |
| `GET /` | `302` to `ROOT_REDIRECT_URL` if set, else `404` |

## Route registration order

`/health`, `/docs`, `/redoc`, `/openapi.json`, `/api/v1/*` are registered **before** `/{code}`; the
reserved-alias list guarantees no link can ever shadow them.
