# ArchLink — Project Plan

Living document. Tick boxes as work lands; record any change of direction as an ADR in [`adr/`](adr/README.md).

## 1. Goal

A self-hostable, open-source URL shortener with analytics, usable from a browser (Next.js), a native
desktop app (Tauri) and a terminal (Rust CLI), backed by one FastAPI service deployable on FastAPI Cloud.

## 2. Scope

### In scope for v1 (0.1.0)

**API** — full spec in [api.md](api.md)
- Links: create (URL + optional alias + optional expiry), list (paginated), get, delete, stats
- Public `GET /{code}` 307 redirect with background click logging; `HEAD` without logging; 410 when expired
- Collision-free base62 codes; URL validation; 409 on duplicate alias; reserved aliases
- **Auth:** admin key (required) · optional scoped API tokens · optional Google sign-in with users/roles
- Rate limiting (create + auth), CORS, consistent error model, `/health`
- SQLModel + Alembic; `DATABASE_URL` with SQLite fallback

**Web** — login (Google or token), links table, create form, link detail with charts + QR, token
management, admin user list

**Desktop** — same screens, server profiles, OS keychain, Google/token login, tray, global
"shorten clipboard" shortcut, notifications, autostart, auto-update

**CLI** — `archlink` with login (Google / token / none), shorten, list, info, stats, delete, open,
expand, token management, profiles, JSON output, shell completions ([cli.md](cli.md))

**Project** — docs, CI, release automation, docker-compose for self-hosting

### Stretch (post-v1)
- `PATCH /api/v1/links/{code}` (edit target / expiry)
- Session management UI (`/api/v1/auth/sessions`)
- Bulk create / CSV import & export; tags & search
- More sign-in providers (GitHub, generic OIDC)
- Unique-visitor counts via salted daily hash
- Browser extension; custom domains per link

### Out of scope
- Link-in-bio pages, paid plans, A/B redirect splitting, password-based accounts

## 3. Decisions

| Question | Decision | ADR |
|---|---|---|
| Auth model | Admin key + **optional** tokens + **optional** Google sign-in, brokered by the API for every client | [0004](adr/0004-auth-model.md), [0012](adr/0012-optional-api-tokens.md), [0013](adr/0013-google-sign-in-api-broker.md) |
| CLI language | Rust, sharing `archlink-core` with desktop | [0011](adr/0011-rust-cli-shared-core.md) |
| Desktop UI | Remote client; SolidJS + Vite (supersedes the React default in 0006) | [0006](adr/0006-desktop-remote-client-vite.md), [0014](adr/0014-solidjs-desktop.md) |
| License | MIT | [0009](adr/0009-mit-license.md) |
| Repo & tooling | Monorepo with per-app lockfiles (pnpm per app, uv, one Cargo workspace); no Turborepo | [0001](adr/0001-monorepo.md) |
| Production Postgres | Any Postgres via `DATABASE_URL`; hosted on Neon | [0007](adr/0007-sqlmodel-sync-alembic.md) |
| Versioning | One repo version, release-please | [0016](adr/0016-single-version-release-please.md) |
| Hosting | API on FastAPI Cloud; web on Vercel; everything served from `archlink.murtazapatel.dev` (the web app forwards `/api/*` and short codes) | — |

## 4. Milestones

### M0 — Repository scaffolding ✅
- [x] Folder layout, README, LICENSE, CONTRIBUTING, CoC, SECURITY
- [x] `.gitignore`, `.editorconfig`, issue/PR templates, `.env.example` files
- [x] Git repository on GitHub, default branch `main`
- [x] Root `Cargo.toml` workspace (`crates/archlink-core`, `apps/cli`, `apps/desktop/src-tauri`)
- [x] `apps/api` with uv; per-app pnpm projects (a pnpm workspace / Turborepo wasn't needed)
- [x] CI (`.github/workflows/ci.yml`) with path filters per app; CodeQL; PR-title check
- [x] Contact addresses: security via GitHub private reporting; `conduct@` / `abuse@` / `privacy@` forwarded

### M1 — Documentation & spec ✅
- [x] Architecture, API spec, data model, CLI reference, configuration, dev guide, self-hosting, security
- [x] ADRs 0001–0017

### M2 — API core ✅ (#30)
- [x] `config.py`, `db.py` (SQLite fallback), `models.py`, first migration
- [x] `schemas.py`, error model + handlers
- [x] `services/shortcode.py` (base62 + retry), `services/links.py` (ownership filtering)
- [x] `deps` principal resolution (admin key, API tokens, sessions), scopes
- [x] Links CRUD, `/auth/me`, `/auth/features`, `/health`
- [x] Tests ≥ 90 % coverage on `app/` (currently ~98 %, SQLite and Postgres)

### M3 — Redirects, analytics, tokens ✅ (#30)
- [x] `GET/HEAD /{code}` with 307 / 404 / 410 and `no-store`
- [x] Background click logger; country, device, referrer host; stats with `days`
- [x] Optional API tokens: mint / hash / verify / revoke, scopes, `last_used_at`
- [x] Rate limits (`limits`), CORS, security headers
- [x] Deployed to FastAPI Cloud + Neon Postgres; CI deploys after the tests and stack smoke test pass

### M4 — Google sign-in ✅ (#33)
- [x] Google authorize URL, code exchange, ID token verification (JWKS), allowlist, roles
- [x] `login_requests` flow: start → callback → one-time code → `POST /auth/token` (PKCE) → `als_`
- [x] `oob` page for headless; `logout`; admin users endpoints; dev sign-in for local work
- [x] Tests with mocked Google endpoints and signed test ID tokens
- [x] Google OAuth client and verified branding for the hosted service

### M5 — Shared packages ✅
- [x] OpenAPI export script; `packages/api-client` generation; CI staleness check
- [x] `crates/archlink-core`: client, types, errors, PKCE + loopback/oob, duration parsing; wiremock tests
- [x] ~~`packages/ui`~~ superseded: web and desktop have their own UIs ([ADR-0014](adr/0014-solidjs-desktop.md))

### M6 — CLI ✅ (#37)
- [x] clap command tree per [cli.md](cli.md); profiles + config file; keychain storage
- [x] Login: token, Google (loopback + `--no-browser`), none
- [x] Human tables + `--json`; exit codes; completions
- [x] `assert_cmd` tests; release binaries for Linux, macOS and Windows
- [ ] crates.io and AUR publishing (needs tokens, see the owner checklist)

### M7 — Web app ✅
- [x] Landing page with **guest shortener** (no sign-in, links expire after 7 days, no stats)
- [x] Product docs with Fumadocs (`apps/web/content/docs`)
- [x] Signed-in dashboard: links, create, detail (charts + QR), analytics, API tokens, settings
- [x] Real Google sign-in via the API; encrypted session cookie; profile menu in the navbar
- [x] Privacy Policy and Terms of Service
- [x] Playwright e2e on desktop + mobile viewports against a live API
- [x] Deployed on Vercel at `archlink.murtazapatel.dev`, with automatic deploys from `main`

### M8 — Desktop app
- [x] Tauri v2 + SolidJS + Vite + Tailwind v4; frameless window
- [x] Storybook, Biome, rustfmt ([ADR-0015](adr/0015-storybook.md))
- [x] IPC commands over `archlink-core` (mock adapter kept for browser, Storybook and tests)
- [x] Profiles (`tauri-plugin-store`) + OS keychain; Google (PKCE + loopback) and token login
- [x] Screens wired to the API: links, create, detail, analytics, tokens, users, settings
- [x] Release builds for Linux (AppImage, deb, rpm), macOS (dmg) and Windows (msi, exe)
- [ ] Content Security Policy (`tauri.conf.json` still has `"csp": null`)
- [ ] Tray; global "shorten clipboard" shortcut; notifications; autostart
- [ ] Updater + signing (needs keys, see the owner checklist)

### M9 — Releases ✅
- [x] `docker-compose.yml` (api + postgres + web) and a smoke test run in CI
- [x] release-please with one repo version; lockfiles, API version and OpenAPI document bumped with it
- [x] Released v0.2.0 → v0.3.2 with notes and downloads

## 5. Risks

| Risk | Mitigation |
|---|---|
| Country detection depends on host headers that may not exist on FastAPI Cloud | Configurable header list + optional GeoLite2; falls back to `unknown` |
| In-memory rate limits don't span multiple instances | Optional Redis `RATE_LIMIT_STORAGE_URI` |
| Background tasks lost if the process dies right after responding | Acceptable for analytics; isolated so a queue can replace it ([ADR-0008](adr/0008-background-click-logging.md)) |
| Clients drift from the API | Generated TS client + Rust contract tests + CI checks ([ADR-0005](adr/0005-api-contract-openapi.md)) |
| OAuth flow mistakes (open redirect, code replay) | PKCE required, strict redirect allowlist, single-use 60 s codes, dedicated tests ([ADR-0013](adr/0013-google-sign-in-api-broker.md)) |
| Ownership bugs leak links between users | Filtering only in service layer; explicit cross-user tests |
| Linux keychain unavailable (headless) for CLI | Fallback to `0600` config file with warning; `ARCHLINK_TOKEN` env |
| Open-redirect abuse on public instances | Authenticated creation, `BLOCKED_DOMAINS`, rate limits ([security](security-and-privacy.md)) |
