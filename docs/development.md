# Development Guide

## Prerequisites

| Tool | Version | Used by |
|---|---|---|
| Python | 3.12+ | API |
| [uv](https://docs.astral.sh/uv/) | latest | API deps, venv, Python install |
| Node.js | 22+ (LTS) | web, desktop UI, packages |
| pnpm | 9+ (via `corepack enable`) | JS workspace |
| Rust | stable (via rustup) | CLI, desktop, core |
| Tauri system deps | see below | desktop |

**Tauri deps on Arch Linux:**

```bash
sudo pacman -S --needed webkit2gtk-4.1 base-devel curl wget file openssl \
  appmenu-gtk-module libappindicator-gtk3 librsvg xdotool
```

Other OSes: <https://v2.tauri.app/start/prerequisites/>.

The CLI/desktop keychain needs a Secret Service provider on Linux (GNOME Keyring or KeePassXC).

## First-time setup

```bash
corepack enable
pnpm install                         # all JS workspaces
(cd apps/api && uv sync)             # Python venv + deps
cargo build                          # Rust workspace (core, cli, desktop)
```

## Running each piece

### API — http://localhost:8000

```bash
cd apps/api
cp .env.example .env                 # set ARCHLINK_API_KEY
uv run alembic upgrade head          # creates archlink.db (SQLite)
AUTH_DEV_LOGIN=true uv run fastapi dev   # auto-reload; Swagger at /docs
```

`AUTH_DEV_LOGIN=true` turns on a local stand-in for Google: every client's "Sign in with Google" opens a
page on the API where you type any email. It's refused outside `development`/`test`.

Use Postgres locally instead: `docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=dev postgres:18-alpine` and set
`DATABASE_URL=postgresql+psycopg://postgres:dev@localhost:5432/postgres`.

### Web — http://localhost:3000

```bash
cp apps/web/.env.example apps/web/.env.local
pnpm --filter web dev
```

### Desktop

```bash
cd apps/desktop
pnpm install
pnpm tauri dev          # native app
pnpm storybook          # component explorer on :6006
pnpm check && pnpm typecheck && pnpm lint:rust
```

### CLI

```bash
cargo run -p archlink-cli -- --server http://localhost:8000 login --token
cargo run -p archlink-cli -- shorten https://example.com --alias hello
```

### Everything at once

```bash
pnpm dev        # Turborepo runs api + web in parallel
```

## Testing Google sign-in locally

1. Google Cloud Console → *APIs & Services* → *Credentials* → *Create OAuth client ID* → **Web application**.
2. Authorized redirect URI: `http://localhost:8000/api/v1/auth/google/callback`.
3. Put the id/secret in `apps/api/.env`, plus `AUTH_ALLOWED_EMAILS=you@gmail.com`, `ADMIN_EMAILS=you@gmail.com`,
   `AUTH_REDIRECT_URIS=http://localhost:3000/auth/callback`.
4. While the consent screen is in *Testing* mode, add your account as a test user.

## Generating the API client

```bash
pnpm gen:client     # exports apps/api OpenAPI → packages/api-client (commit the result)
```

Run it after any change to API schemas or routes. CI fails if it's stale.

## Tests & checks

| Area | Command |
|---|---|
| API tests | `cd apps/api && uv run pytest` |
| API lint/format/types | `uv run ruff check . && uv run ruff format --check . && uv run mypy app` |
| JS lint/types/tests | `pnpm lint && pnpm typecheck && pnpm test` |
| Web e2e | `pnpm --filter web test:e2e` (Playwright; starts API + web) |
| Rust | `cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test` (style in root `rustfmt.toml`) |
| Desktop UI | `cd apps/desktop && pnpm check && pnpm typecheck && pnpm build-storybook` (Biome, see `apps/desktop/biome.json`) |
| All | `pnpm check` |

### What to test

- **API:** every endpoint × every status code in [api.md](api.md); ownership (member can't see others'
  links); token scopes; expired/revoked tokens; redirect logs exactly one click and `HEAD` logs none;
  code-collision retry (monkeypatch the generator); Google flow with a mocked Google token endpoint and
  signed test id_token; PKCE mismatch; single-use codes.
- **Core (Rust):** client against a `wiremock` server; a PKCE vector shared with the API's implementation; duration parsing.
- **CLI:** `assert_cmd` snapshot tests of output and exit codes.
- **Web:** Playwright happy path: login with token → create → visit short link → see 1 click.

## Conventions

- **Commits:** [Conventional Commits](https://www.conventionalcommits.org/) with scopes
  `api`, `web`, `desktop`, `cli`, `core`, `ui`, `client`, `docs`, `ci` — e.g. `feat(cli): add --qr`.
- **Branches:** `feat/…`, `fix/…`, `docs/…` off `main`.
- **Python:** ruff (lint + format), mypy strict on `app/`.
- **TypeScript:** strict mode; **Biome** for lint + format in the desktop app (ESLint/Prettier only if the web app needs Next-specific rules).
- **Rust:** rustfmt, clippy `-D warnings`, `thiserror` in libraries, `anyhow` only in binaries.
