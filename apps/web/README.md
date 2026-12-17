# ArchLink Web

The hosted ArchLink web app (Next.js 16, React 19, Tailwind CSS 4, Fumadocs): landing page with a guest
shortener, product docs, and the signed-in dashboard.

Everything runs against the ArchLink API (`apps/api`). The browser only talks to this app: data is loaded
and changed through server actions (`src/lib/actions.ts`), which call the API with the generated client
(`@archlink/api-client`) and the user's session token.

## Run it locally

```bash
# 1. The API, with the local dev sign-in standing in for Google
cd apps/api
ARCHLINK_API_KEY=dev-admin-key-0123456789 ENVIRONMENT=development AUTH_DEV_LOGIN=true \
  AUTH_REDIRECT_URIS=http://localhost:3000/auth/callback CORS_ORIGINS=http://localhost:3000 \
  RUN_MIGRATIONS_ON_STARTUP=true uv run fastapi dev

# 2. This app
cd apps/web
cp .env.example .env.local   # set SESSION_SECRET (≥ 32 chars)
pnpm install && pnpm dev
```

## Sign-in and session

1. `/login` → the `startSignIn` server action creates a PKCE verifier and `state`, keeps them with `next`
   in a short-lived sealed cookie (`archlink_pkce`), and redirects to the API's
   `/api/v1/auth/google/start` (or the dev provider when Google isn't configured on the API).
2. The API sends the browser back to `/auth/callback?code&state`. The route handler checks `state`,
   exchanges the code with `POST /api/v1/auth/token` and stores the `als_` token in the sealed, `HttpOnly`
   `archlink_session` cookie (iron-session), then redirects to `next` (same-site paths only).
3. A 401 from the API (expired or revoked session) clears the cookie and sends you to
   `/login?error=session_expired`. Sign out revokes the token on the API.

`src/proxy.ts` only checks that the session cookie exists; the server actions check that it's valid.

## Two ways to use it

|                           | Guest (no sign-in)       | Free account (Google)                         |
| ------------------------- | ------------------------ | --------------------------------------------- |
| Create links              | Yes — random 7-char code | Unlimited, custom aliases                     |
| Expiry                    | Always 7 days            | Never, or a date you pick                     |
| Stats                     | None                     | Clicks per day, countries, devices, referrers |
| API tokens, desktop & CLI | —                        | Yes                                           |

## Routes

| Route            | What                                                                                   |
| ---------------- | -------------------------------------------------------------------------------------- |
| `/`              | Landing page + guest shortener + recent guest links (this browser only)                |
| `/docs/*`        | Product docs (MDX in `content/docs`)                                                   |
| `/login`         | Sign in with Google (through the API); shows `?error=`                                 |
| `/auth/callback` | Finishes sign-in (route handler)                                                       |
| `/dashboard`     | Links · `/new` create · `/links/[code]` stats · `/analytics` · `/tokens` · `/settings` |

`src/proxy.ts` sends signed-out visitors from `/dashboard/*` to `/login?next=…`.

## Scripts

| Command                     | What it does                                                   |
| --------------------------- | -------------------------------------------------------------- |
| `pnpm dev`                  | Dev server on http://localhost:3000                            |
| `pnpm build` / `pnpm start` | Production build / serve                                       |
| `pnpm lint`                 | Biome                                                          |
| `pnpm typecheck`            | `next typegen && tsc --noEmit`                                 |
| `pnpm test:e2e`             | Playwright against the real API and a production build (below) |

`pnpm test:e2e` starts the API with `uv run --directory ../api fastapi run` on port 8810 (fresh SQLite
database, dev sign-in instead of Google) and the web app on port 3100, then runs every test on a desktop
and a mobile viewport. Tests create their own accounts, links and tokens. Needs `uv` and `uv sync` in
`apps/api`.

## Layout

```
content/docs/        docs pages (MDX) + meta.json ordering
src/app/             (marketing) landing · docs · login · dashboard · SEO files
src/components/      ui/ primitives · charts/ · marketing/ · dashboard/ · icons.tsx (Tabler)
src/lib/             actions (server actions) · auth (sign-in/out) · api + session (server only)
                     adapters (API → view models) · view (types) · client-data (shared caches)
                     guest-links (this browser's guest links) · site config
```

Design tokens match the desktop app (`apps/desktop/src/styles/index.css`); dark is the default theme.
