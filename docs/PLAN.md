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
| Auth model | Admin key + **optional** tokens + **optional** Google sign-in | [0004](adr/0004-auth-model.md), [0012](adr/0012-optional-api-tokens.md), [0013](adr/0013-google-sign-in-api-broker.md) |
| CLI language | Rust, sharing `archlink-core` with desktop | [0011](adr/0011-rust-cli-shared-core.md) |
| Desktop: remote client vs offline mode | Remote client, React + Vite UI *(default)* | [0006](adr/0006-desktop-remote-client-vite.md) |
| License | MIT *(default — confirm before first public release)* | [0009](adr/0009-mit-license.md) |
| Repo & tooling | Monorepo: pnpm + Turborepo, uv, Cargo workspace *(default)* | [0001](adr/0001-monorepo.md) |
| Production Postgres | Any Postgres via `DATABASE_URL` | [0007](adr/0007-sqlmodel-sync-alembic.md) |

## 4. Milestones

### M0 — Repository scaffolding
- [x] Folder layout, README, LICENSE, CONTRIBUTING, CoC, SECURITY
- [x] `.gitignore`, `.editorconfig`, issue/PR templates, `.env.example` files
- [ ] `git init`, default branch `main`, first commit *(deferred on request)*
- [ ] `pnpm-workspace.yaml`, root `package.json` (scripts: dev, check, gen:client), `turbo.json`
- [ ] Root `Cargo.toml` workspace (`crates/archlink-core`, `apps/cli`, `apps/desktop/src-tauri`)
- [ ] `apps/api/pyproject.toml` via `uv init`
- [ ] Pre-commit hooks (ruff, prettier, rustfmt)
- [ ] CI skeleton (`.github/workflows/ci.yml`) with path filters per app
- [ ] Fill CoC / SECURITY contact emails; set GitHub owner in issue template config

**Done when:** `pnpm install`, `uv sync`, `cargo build` all succeed and CI is green on the empty project.

### M1 — Documentation & spec *(this phase)*
- [x] Architecture, API spec, data model, CLI reference, configuration, dev guide, self-hosting, security
- [x] ADRs 0001–0013
- [ ] Maintainer review; freeze API v1 contract

### M2 — API core ✅ (#30)
- [ ] `config.py`, `db.py` (SQLite fallback + pragmas), `models.py` (all 5 tables), first migration
- [ ] `schemas.py`, error model + handlers
- [ ] `services/shortcode.py` (base62 + retry), `services/links.py` (ownership filtering)
- [ ] `deps.get_principal` (admin key), `require_scope`
- [ ] Links CRUD, `/auth/me`, `/auth/features`, `/health`
- [ ] Tests ≥ 90 % coverage on `app/`

### M3 — Redirects, analytics, tokens ✅ (#30)
- [ ] `GET/HEAD /{code}` with 307 / 404 / 410 and `no-store`
- [ ] Background click logger; `geo.py`, `useragent.py`; stats endpoint with `days`
- [ ] Optional API tokens: mint / hash / verify / revoke, scopes, `last_used_at`
- [ ] slowapi limits; CORS; security headers
- [ ] Deploy to FastAPI Cloud + Postgres; smoke test

### M4 — Google sign-in ✅ (#33)
- [ ] `services/google.py`: authorize URL, code exchange, id_token verification, allowlist, roles
- [ ] `login_requests` flow: start → callback → one-time code → `POST /auth/token` (PKCE) → `als_`
- [ ] `oob` page for headless; `logout`; admin users endpoints
- [ ] Tests with mocked Google endpoints and signed test id_tokens

### M5 — Shared packages ✅ (core + TS client; packages/ui superseded by ADR-0014)
- [ ] OpenAPI export script; `packages/api-client` generation; CI staleness check
- [ ] `packages/ui` (Tailwind preset, links table, forms, stat cards, charts, QR, login panel)
- [ ] `crates/archlink-core`: client, types, errors, PKCE + loopback/oob, duration parsing; wiremock tests

### M6 — CLI ✅
- [ ] clap command tree per [cli.md](cli.md); profiles + config file; keychain storage
- [ ] Login: token, Google (loopback + `--no-browser`), none
- [ ] Human tables + `--json`; exit codes; completions
- [ ] `assert_cmd` tests; release workflow (binaries, crates.io, AUR)

### M7 — Web app (hosted SaaS front end)
- [x] Landing page with **guest shortener** (no sign-in, links expire after 7 days, no stats)
- [x] Product docs with Fumadocs (`apps/web/content/docs`)
- [x] Signed-in dashboard: links, create, detail (charts + QR), analytics, API tokens, settings
- [x] `proxy.ts` guard; Playwright e2e on desktop + mobile viewports
- [x] Replace mocks: real Google sign-in via the API ([ADR-0013](adr/0013-google-sign-in-api-broker.md)), server-side session cookie
- [x] Dashboard, guest form, tokens and settings on the real API (server actions); e2e against a live API with dev sign-in
- [x] API: public guest-create endpoint ([ADR-0017](adr/0017-guest-links.md))
- [ ] Deploy to Vercel at `archlink.murtazapatel.dev`

### M8 — Desktop app
- [x] Tauri v2 + SolidJS + Vite + Tailwind v4 scaffold; frameless window + window-control capabilities
- [x] UI implemented on mock data ([ADR-0014](adr/0014-solidjs-desktop.md))
- [x] Storybook, Biome, rustfmt ([ADR-0015](adr/0015-storybook.md))
- [x] IPC commands over `archlink-core` replacing mock actions (mock adapter kept for browser, Storybook and tests)
- [x] Profiles (`tauri-plugin-store`) + OS keychain; Google (PKCE + loopback) and token login
- [x] Screens wired to the API: links (sparklines), create, detail (per-range stats), analytics overview, tokens, users, settings (profiles, health, account deletion)
- [ ] CSP
- [ ] Tray; global shortcut; clipboard; notifications; autostart
- [ ] Updater + signing; CI builds on Linux / macOS / Windows

### M9 — Release 0.1.0
- [ ] `docker-compose.yml` (api + postgres + web)
- [x] release-please (single repo version `vX.Y.Z`, [ADR-0016](adr/0016-single-version-release-please.md)), CI, pre-commit hook, Dependabot
- [ ] Add `apps/api`, `apps/cli` versions to `release-please-config.json` extra-files when they exist
- [ ] Screenshots, CHANGELOG, tag `v0.1.0`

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
