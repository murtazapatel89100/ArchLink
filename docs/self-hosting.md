# Self-hosting & Deployment

| Piece | Recommended target | Alternatives |
|---|---|---|
| API | **FastAPI Cloud** | Docker on any VPS, Fly.io, Render, Railway |
| Database | Managed Postgres (Neon, Supabase, …) | Self-run Postgres; SQLite on a single VPS |
| Web | **Vercel** | Any Node host, Docker |
| Desktop | GitHub Releases (auto-update) | — |
| CLI | GitHub Releases, crates.io, AUR | — |

## 1. Database

Create a Postgres database and take its connection string in SQLAlchemy form:

```
postgresql+psycopg://USER:PASSWORD@HOST:5432/DBNAME?sslmode=require
```

## 2. API on FastAPI Cloud

> FastAPI Cloud is new; confirm the exact commands and entrypoint config against its docs at deploy time.

```bash
cd apps/api
uv run fastapi login
uv run fastapi deploy          # first run creates the app and prints its URL
```

1. Set environment variables in the FastAPI Cloud dashboard — at minimum `ARCHLINK_API_KEY`,
   `DATABASE_URL`, `PUBLIC_BASE_URL`, `ENVIRONMENT=production`, `CORS_ORIGINS`. Full list:
   [configuration.md](configuration.md#api-appsapi).
2. Run migrations against the production DB (from your machine or CI):
   ```bash
   DATABASE_URL='postgresql+psycopg://…' uv run alembic upgrade head
   ```
3. Check: `curl https://<your-app>/health`.
4. Country stats: check which geo header your host sends (`curl` a debug endpoint or logs) and set
   `GEO_COUNTRY_HEADERS`, or ship a GeoLite2 DB via `GEOIP_DB_PATH`.
5. Custom short domain: point it at the API and update `PUBLIC_BASE_URL`.

## 3. Google sign-in (optional)

1. Google Cloud Console → *OAuth consent screen*: app name "ArchLink", scopes `openid email profile`.
   Publish it (or keep *Testing* and add test users).
2. *Credentials* → *Create OAuth client ID* → **Web application**.
   Authorized redirect URI: `https://<PUBLIC_BASE_URL>/api/v1/auth/google/callback` — the **only** one needed;
   web, desktop and CLI all go through the API.
3. Set on the API: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `AUTH_ALLOWED_EMAILS` and/or
   `AUTH_ALLOWED_DOMAINS`, `ADMIN_EMAILS`, `AUTH_REDIRECT_URIS=https://<dashboard>/auth/callback`.

## 4. Web on Vercel

1. Import the repo, set **Root Directory** to `apps/web` (Vercel detects the pnpm workspace).
2. Env vars: `ARCHLINK_API_URL`, `APP_URL`, `SESSION_SECRET`.
3. Add the dashboard origin to the API's `CORS_ORIGINS` (only needed for browser calls; the dashboard
   calls the API server-side) and its callback to `AUTH_REDIRECT_URIS`.

## 5. Docker / single VPS

`docker-compose.yml` runs `postgres`, `api` and `web`; the API applies migrations on start
(`RUN_MIGRATIONS_ON_STARTUP=true` in its image).

```bash
cp .env.example .env          # POSTGRES_PASSWORD, ARCHLINK_API_KEY, SESSION_SECRET, URLs, Google…
docker compose up -d --build
scripts/smoke.sh              # optional: end-to-end check (needs ARCHLINK_API_KEY in the env)
```

Put Caddy or nginx in front for TLS, set `TRUST_PROXY_HEADERS=true` so rate limiting sees real client IPs,
and if running more than one API replica set `RATE_LIMIT_STORAGE_URI=redis://…`.

## 6. Desktop releases

Merging the release-please PR tags `vX.Y.Z` and triggers `tauri-action` (`.github/workflows/release-please.yml`) to build Linux (`.AppImage`, `.deb`, `.rpm`), macOS (`.dmg`) and
Windows (`.msi`, `.exe`) and attach them to a GitHub Release with a `latest.json` for the updater.

One-time setup: `pnpm --filter desktop tauri signer generate`, store the private key and password as
repo secrets `TAURI_SIGNING_PRIVATE_KEY` / `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`, commit the public key
into `tauri.conf.json`. Apple notarization / Windows signing are optional extras.

## 7. CLI releases

The same `vX.Y.Z` release will build CLI static binaries (Linux x86_64/aarch64 musl, macOS universal, Windows x86_64),
publishes them to GitHub Releases with checksums, publishes `archlink-cli` to crates.io, and updates the
`archlink-cli-bin` AUR package.

## 8. Backups & upgrades

- Back up Postgres (provider snapshots or `pg_dump`). SQLite: copy `archlink.db` while stopped, or `sqlite3 .backup`.
- Upgrades: deploy new code → `alembic upgrade head`. Migrations are additive within a minor version.
- Rotating the admin key: change `ARCHLINK_API_KEY` and redeploy; tokens and sessions are unaffected.
