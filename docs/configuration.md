# Configuration

All configuration is via environment variables (12-factor). Each app ships a `.env.example`.

## API (`apps/api`)

Read only in `app/config.py` (pydantic-settings). Unknown vars are ignored.

| Variable | Default | Required | Description |
|---|---|---|---|
| `ARCHLINK_API_KEY` | — | **yes** | Admin key. ≥ 32 chars recommended. App refuses to start without it |
| `DATABASE_URL` | `sqlite:///./archlink.db` | no | SQLAlchemy URL. Prod: `postgresql+psycopg://user:pass@host/db` |
| `PUBLIC_BASE_URL` | `http://localhost:8000` | prod: yes | Used to build `short_url` |
| `ENVIRONMENT` | `development` | no | `development` \| `production` \| `test` |
| `DOCS_ENABLED` | `true` | no | Serve `/docs`, `/redoc`, `/openapi.json` |
| `CORS_ORIGINS` | `http://localhost:3000` | no | Comma-separated origins; `*` allowed only when `ENVIRONMENT=development` |
| `RATE_LIMIT_CREATE` | `20/minute` | no | `limits` syntax for `POST /api/v1/links` |
| `RATE_LIMIT_GUEST` | `10/minute` | no | Per-IP limit for `POST /api/v1/links/guest` |
| `RATE_LIMIT_AUTH` | `10/minute` | no | Per-IP limit for `/api/v1/auth/*` sign-in endpoints |
| `GUEST_LINKS_ENABLED` | `true` | no | Allow guest links (no sign-in) |
| `GUEST_LINK_TTL_DAYS` | `7` | no | Lifetime of guest links |
| `RUN_MIGRATIONS_ON_STARTUP` | `false` | no | Run `alembic upgrade head` when the app starts (handy on hosts without a release step) |
| `RATE_LIMIT_STORAGE_URI` | `memory://` | no | e.g. `redis://host:6379/0` for multi-instance deployments |
| `TRUST_PROXY_HEADERS` | `false` | no | Use `X-Forwarded-For` for client IP (enable only behind a trusted proxy) |
| `GEO_COUNTRY_HEADERS` | `cf-ipcountry,x-vercel-ip-country,x-country-code` | no | Headers checked in order for a country code |
| `GEOIP_DB_PATH` | — | no | Path to a MaxMind GeoLite2-Country `.mmdb` used when no header matches |
| `SHORTCODE_LENGTH` | `7` | no | 5–16 |
| `TOKENS_ENABLED` | `true` | no | Enable optional API tokens (`/api/v1/tokens`) |
| `GOOGLE_CLIENT_ID` | — | no | Google OAuth client id. Google sign-in is enabled only when this **and** the secret are set |
| `GOOGLE_CLIENT_SECRET` | — | no | Google OAuth client secret |
| `AUTH_ALLOW_ANY_EMAIL` | `false` | no | Public sign-up: any verified Google account may sign in (use for a hosted service) |
| `AUTH_ALLOWED_EMAILS` | — | no | Comma-separated emails allowed to sign in with Google |
| `AUTH_ALLOWED_DOMAINS` | — | no | Comma-separated email domains allowed (e.g. `example.com`). Empty + empty emails = nobody (fail closed) |
| `ADMIN_EMAILS` | — | no | Comma-separated emails that get the `admin` role on login |
| `AUTH_REDIRECT_URIS` | — | no | Extra allowed OAuth client redirects, e.g. `https://dash.example.com/auth/callback`. Loopback and `oob` are always allowed |
| `SESSION_TOKEN_TTL_DAYS` | `30` | no | Lifetime of `als_` session tokens |
| `AUTH_DEV_LOGIN` | `false` | no | Local stand-in for Google (sign in as any email). **Refused unless `ENVIRONMENT` is `development` or `test`** |
| `ROOT_REDIRECT_URL` | — | no | Where `GET /` redirects (e.g. the web dashboard) |
| `BLOCKED_DOMAINS` | — | no | Comma-separated target hosts rejected on create (anti-abuse) |
| `LOG_LEVEL` | `info` | no | `debug` `info` `warning` `error` |

Generate a key: `python -c "import secrets; print(secrets.token_urlsafe(40))"`

## Web (`apps/web`)

| Variable | Default | Required | Description |
|---|---|---|---|
| `ARCHLINK_API_URL` | `http://localhost:8000` | **yes** | API base URL, used server-side only (the browser never calls the API directly) |
| `APP_URL` | `http://localhost:3000` | **yes** | Public URL of the web app. `APP_URL/auth/callback` must be in the API's `AUTH_REDIRECT_URIS`. An `https://` URL makes the cookies `Secure` |
| `SESSION_SECRET` | — | **yes** | ≥ 32 chars; encrypts the session cookie (`archlink_session`, iron-session). Rotating it signs everyone out |

The session cookie holds the API session token (`als_…`) sealed with `SESSION_SECRET`; it is `HttpOnly`,
`SameSite=Lax` and lasts up to 30 days (the API's `SESSION_TOKEN_TTL_DAYS` decides when the token itself
expires). Sign-in uses the API's broker with PKCE: the web app never sees a Google credential.
Template: [`apps/web/.env.example`](../apps/web/.env.example).

No `NEXT_PUBLIC_*` variable may ever contain a credential.

## Desktop (`apps/desktop`)

No runtime env vars — servers and credentials are configured in-app (profiles + OS keychain).
Build/release-time only:

| Variable | Where | Description |
|---|---|---|
| `TAURI_SIGNING_PRIVATE_KEY` | CI secret | Signs updater artifacts |
| `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | CI secret | Password for the above |
| Apple / Windows signing vars | CI secret | Optional OS code signing |

## CLI (`apps/cli`)

| Variable | Description |
|---|---|
| `ARCHLINK_SERVER` | Server URL, overrides profile |
| `ARCHLINK_TOKEN` | Token or admin key, overrides keychain/config |
| `ARCHLINK_PROFILE` | Profile name to use |
| `NO_COLOR` | Disable colors |

See [cli.md](cli.md#configuration) for the config file.
