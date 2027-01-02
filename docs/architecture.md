# Architecture

## 1. Overview

```
                     ┌───────────────────────────────────────────┐
 Anyone with a  ───▶ │  GET /{code}         public, 307 redirect │
 short link          │                                           │
                     │          ArchLink API (FastAPI)           │──▶ Postgres (prod)
 Web dashboard ────▶ │  /api/v1/*           credential required  │    SQLite  (local)
 (Next.js server)    │                                           │
                     │  /api/v1/auth/google/*  ◀──────────────▶  │──▶ Google OAuth (optional)
 Desktop app ──────▶ │                                           │
 (Tauri Rust core)   │  BackgroundTasks ─▶ click logger          │
                     │                                           │
 CLI ──────────────▶ └───────────────────────────────────────────┘
 (Rust)
```

| Unit | Language | Runs where | Talks to |
|---|---|---|---|
| `apps/api` | Python | FastAPI Cloud / Docker / any ASGI host | Database, Google |
| `apps/web` | TypeScript | Vercel / any Node host | API (server-side only) |
| `apps/desktop` | Rust + TS | User's machine | API (from Rust, never from the webview) |
| `apps/cli` | Rust | User's terminal / CI | API |
| `crates/archlink-core` | Rust | library | shared by desktop + CLI |
| `packages/api-client` | TypeScript | library | shared by web + desktop UI |
| `packages/ui` | TypeScript | library | shared by web + desktop UI |

## 2. Authentication model

Summary (full detail in [api.md](api.md#authentication) and [ADR-0004](adr/0004-auth-model.md)):

| Credential | Required? | Created by | Used by |
|---|---|---|---|
| Admin key (`ARCHLINK_API_KEY`) | **yes** (bootstrap/root) | env var | ops, scripts, first login |
| API token `alk_…` | optional | admin key or a signed-in user | CLI, scripts, CI, integrations |
| Session token `als_…` | optional (Google) | Google sign-in via the API | web, desktop, CLI |

Feature matrix:

| `GOOGLE_*` set? | `TOKENS_ENABLED` | Result |
|---|---|---|
| no | false | Single admin key only — the simplest possible deployment |
| no | true | Admin key + scoped tokens (default) |
| yes | true | Multi-user: Google accounts own their links; tokens per user |

### Google sign-in — the API is the OAuth broker

Only the API holds the Google client secret and talks to Google. Every client — web, desktop, CLI — does
the **same** authorization-code + PKCE handshake against the API, differing only in its `redirect_uri`:

| Client | `redirect_uri` | Where the verifier lives |
|---|---|---|
| Web | `APP_URL/auth/callback` (allowlisted) | encrypted httpOnly cookie on the web server |
| Desktop | `http://127.0.0.1:<random>/callback` | Rust memory |
| CLI | loopback, or `oob` for headless | Rust process memory |

So a self-hoster registers **one** Google OAuth client with **one** redirect URI
(`PUBLIC_BASE_URL/api/v1/auth/google/callback`). See [ADR-0013](adr/0013-google-sign-in-api-broker.md).

## 3. API internals

```
app/
├── main.py          create_app(): middleware (CORS, rate limit), exception handlers, routers
├── config.py        Settings (pydantic-settings) — the only place env vars are read
├── db.py            engine, SessionDep, SQLite fallback + pragmas
├── models.py        SQLModel tables: User, Link, Click, ApiToken, LoginRequest
├── schemas.py       Pydantic request/response models, ErrorResponse
├── deps.py          get_principal (resolves any credential), require_scope(), pagination, limiter
├── routes/
│   ├── links.py     /api/v1/links CRUD
│   ├── stats.py     /api/v1/links/{code}/stats
│   ├── auth.py      /api/v1/auth/* (me, features, google start/callback, token, logout)
│   ├── tokens.py    /api/v1/tokens
│   ├── users.py     /api/v1/users (admin)
│   ├── health.py    /health
│   └── redirect.py  /{code}   ← registered LAST so it never shadows other routes
└── services/
    ├── shortcode.py base62 generation, alias validation, reserved words
    ├── links.py     create/list/get/delete with ownership filtering
    ├── clicks.py    build + persist a Click from a header snapshot
    ├── geo.py       country: headers → optional GeoLite2 → "unknown"
    ├── useragent.py device classification
    ├── stats.py     aggregation queries
    ├── tokens.py    mint (random + hash), verify, revoke, touch last_used
    └── google.py    authorize URL, code exchange, id_token verification, allowlist
```

**Principal.** `deps.get_principal` turns any credential into one object used everywhere downstream:

```python
Principal(kind="admin_key" | "token" | "session", user: User | None, scopes: set[str], is_admin: bool)
```

Admin key is compared with `secrets.compare_digest`; tokens are looked up by SHA-256 hash.
Routes depend on `require_scope("links:write")` etc.; services receive the principal and apply
ownership filters. Routes stay thin: parse → service → schema.

## 4. Request flows

### 4.1 Create a link

```
Client ──POST /api/v1/links {url, alias?, expires_at?}──▶ API
  1. get_principal + require_scope("links:write")   → 401 / 403
  2. rate limiter                                   → 429
  3. schema validation                              → 422 (URL, alias format, past expiry, blocked domain)
  4. alias? reserved → 422 · taken → 409 · else insert
     none?  generate base62, insert, retry on unique violation (max 5)
  5. owner_id = principal.user?.id   →  201 LinkOut
```

### 4.2 Redirect

```
Visitor ──GET /{code}──▶ API
  1. SELECT link WHERE code = :code (unique index)
  2. not found → 404 · expired → 410
  3. schedule background task: log_click(link_id, {user-agent, referer, geo headers, client ip})
  4. 307 Location: target_url, Cache-Control: no-store
  ── response sent ──
  5. background (own DB session): resolve country/device/referrer → INSERT click,
     UPDATE links SET click_count = click_count + 1; the IP is dropped after geo lookup
```

`Cache-Control: no-store` stops browsers caching the redirect, which would hide repeat clicks.

### 4.3 Stats

Four aggregate queries over `clicks` filtered by `link_id` and time window, served by the
`(link_id, ts)` index. See [data-model.md](data-model.md#queries).

## 5. Web app

- Next.js App Router; data fetched in **Server Components**, mutations via **Server Actions**.
- The browser never sees any ArchLink credential. The credential lives in an encrypted, httpOnly,
  `SameSite=Lax`, `Secure` session cookie (iron-session); server code reads it and calls the API.
- **Sign-in** is Google only (or the API's dev sign-in locally): the login action creates the PKCE
  verifier + state (encrypted cookie) → API `/auth/google/start` → Google → API callback →
  `/auth/callback` exchanges the code at `POST /api/v1/auth/token` → stores `als_` in the session.
- `proxy.ts` guards `/dashboard`, and lets the web app and the API share one host: `/api/*` is
  forwarded to the API, and a single path segment that isn't a page is followed as a short link
  (visitor IP, user agent, referrer and country are passed on for the click log).
- Routes: `/` (landing + guest shortener), `/docs`, `/privacy`, `/terms`, `/login`, `/dashboard`
  (links), `/dashboard/new`, `/dashboard/links/[code]`, `/dashboard/analytics`, `/dashboard/tokens`,
  `/dashboard/settings`.
- Hosted on Vercel at `archlink.murtazapatel.dev`; the API runs on FastAPI Cloud behind it.

## 6. Desktop app

```
┌───────────── Tauri window ─────────────┐
│ SolidJS + Vite UI (apps/desktop/src)   │
│   invoke("create_link", {...}) ────────┼──▶ src-tauri (thin command layer)
└────────────────────────────────────────┘        └─▶ archlink-core ──▶ ArchLink API
                                                   ├─ keyring (credentials)
                                                   ├─ tauri-plugin-store (profiles, prefs)
                                                   └─ planned: tray, global shortcut, notifications,
                                                      updater, autostart
```

- The webview has no network access to the API; all calls are Rust IPC commands. Keeps credentials out
  of JS and avoids CORS.
- **Profiles:** `{id, name, base_url}` in the store; credential in the OS keychain
  (service `dev.murtazapatel.archlink`, account = profile id).
- **Google login:** core opens the system browser, listens on a loopback port, completes PKCE.
- **Shorten clipboard** (default `Ctrl/Cmd+Shift+L`): read clipboard → validate → create → write short
  URL back → notification.

IPC commands: `list_profiles`, `save_profile`, `delete_profile`, `set_active_profile`, `auth_features`,
`login_token`, `login_google`, `logout`, `whoami`, `list_links`, `get_link`, `create_link`, `delete_link`,
`get_stats`, `list_tokens`, `create_token`, `revoke_token`, `shorten_clipboard`.

## 7. CLI

Thin `clap` front-end over `archlink-core`; see [cli.md](cli.md).

## 8. Shared Rust core (`crates/archlink-core`)

```
archlink-core/
├── client.rs     Client { base_url, credential: Option<Credential> } — async reqwest, all endpoints
├── types.rs      serde structs mirroring the API schemas
├── error.rs      ApiError { status, code, detail } + thiserror enum
├── oauth.rs      PKCE (S256), loopback listener on 127.0.0.1:0, oob flow
└── duration.rs   "7d" / RFC 3339 parsing for --expires
```

No UI, no keychain, no config-file logic — those differ between CLI and desktop and live in each app.

## 9. Shared contract

```
apps/api ──(export openapi.json, no server needed)──▶ packages/api-client/openapi.json
     ├─ openapi-typescript ─▶ packages/api-client/src/schema.d.ts   (web, desktop UI)
     └─ contract tests in crates/archlink-core deserialize example payloads from the schema
```

CI regenerates the TS client and fails if it differs from what's committed
([ADR-0005](adr/0005-api-contract-openapi.md)).

## 10. Cross-cutting

| Concern | Approach |
|---|---|
| Errors | One JSON shape `{"detail", "code"}` (+ `errors` for 422) — see [api.md](api.md#errors) |
| Logging | Structured JSON in prod, pretty in dev; request id per request; credentials never logged |
| Time | Stored and returned in UTC, ISO-8601 with `Z` |
| Versioning | `/api/v1`; breaking changes → `/api/v2` ([ADR-0002](adr/0002-api-prefix-and-root-redirect.md)) |
| Config | 12-factor env vars — [configuration.md](configuration.md) |
