# What I need from you

Everything in ArchLink that can be built and tested without your accounts is done in the repo. These are
the things only you can provide or decide. Tick them off as you go.

## 0. Right now

- [ ] **Keep some disk space free.** ArchLink's own build output and stale package caches were
      cleared (`/home` now has ≈15 GB free), but a full Tauri build needs ≈10 GB. More can be
      reclaimed from the pnpm store (≈21 GB, shared with other projects; `pnpm store prune` after
      deleting their `node_modules`), `~/.cache` (browsers, yay), unused Rust toolchains, and
      Docker containers/volumes of other projects (`docker system df`).

## 1. GitHub repository settings ✅

- [x] **Actions may create and approve pull requests.** release-please works and opens release PRs.
- [x] **Squash merging only**, commit title = PR title, head branches deleted after merge.
- [ ] Optional: the **"main protection"** ruleset (squash only, 1 approving review, no deletions or
      force pushes; admins bypass) exists but is **disabled**. Enable it under Settings → Rules if you
      want it enforced. It doesn't require the `ci` checks; add them there if you want that too.

## 2. Google sign-in ✅

- [x] **OAuth consent screen:** branding, authorised domain `murtazapatel.dev`, scopes `openid email profile`.
- [x] **OAuth client (Web application)** with redirect URIs
      `https://archlink.murtazapatel.dev/api/v1/auth/google/callback` and
      `http://localhost:8000/api/v1/auth/google/callback`.
- [x] **`GOOGLE_CLIENT_ID`** and **`GOOGLE_CLIENT_SECRET`** are in `.env.local` and `.env.prod`. Google accepts
      the client and the localhost redirect; the production one works once the site is deployed.
- [ ] Publish the consent screen when going live (until then only its test users can sign in).

Web, desktop and CLI all sign in through the API, so this is the only client needed (ADR-0013).

## 3. Decisions

- [ ] **Who can sign in on the hosted service?** For a public SaaS set `AUTH_ALLOW_ANY_EMAIL=true`
      (any verified Google account). For private use list `AUTH_ALLOWED_EMAILS` / `AUTH_ALLOWED_DOMAINS`
      instead. Default is closed: nobody.
- [ ] **Admins:** which emails get `ADMIN_EMAILS` (sees every link and user).
- [ ] **Guest links on the hosted service:** keep them (default) or set `GUEST_LINKS_ENABLED=false`.

## 4. Hosting the API (FastAPI Cloud)

- [ ] A **Postgres database** (e.g. Neon or Supabase) → its connection string as
      `DATABASE_URL=postgresql+psycopg://…?sslmode=require`.
- [ ] Log in once: `cd apps/api && uv run fastapi login`, then `uv run fastapi deploy`.
- [ ] Set these env vars in the FastAPI Cloud dashboard:

  | Variable | Value |
  |---|---|
  | `ARCHLINK_API_KEY` | generate: `python -c "import secrets; print(secrets.token_urlsafe(40))"` — keep it secret |
  | `DATABASE_URL` | from the step above |
  | `PUBLIC_BASE_URL` | `https://archlink.murtazapatel.dev` |
  | `ENVIRONMENT` | `production` |
  | `RUN_MIGRATIONS_ON_STARTUP` | `true` |
  | `CORS_ORIGINS` | `https://archlink.murtazapatel.dev` |
  | `ROOT_REDIRECT_URL` | `https://archlink.murtazapatel.dev` |
  | `TRUST_PROXY_HEADERS` | `true` (requests arrive through Vercel) |
  | `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | from section 2 |
  | `AUTH_ALLOW_ANY_EMAIL` or `AUTH_ALLOWED_*`, `ADMIN_EMAILS` | from section 3 |
  | `AUTH_REDIRECT_URIS` | `https://archlink.murtazapatel.dev/auth/callback` |

- [ ] Check which header FastAPI Cloud sends with the visitor's country (for country stats) and set
      `GEO_COUNTRY_HEADERS`, or provide a MaxMind GeoLite2 file via `GEOIP_DB_PATH`.

## 5. Hosting the web app (Vercel)

- [ ] Import the repo on Vercel with **Root Directory = `apps/web`**.
- [ ] Env vars: `ARCHLINK_API_URL=` the FastAPI Cloud app's own URL (e.g. `https://archlink-api.fastapicloud.dev`),
      `APP_URL=https://archlink.murtazapatel.dev`, `SESSION_SECRET` (all in `.env.prod`).
      The web app forwards `/api/*` and short codes to that URL, so everything is served from
      `archlink.murtazapatel.dev`.

## 6. DNS for murtazapatel.dev

- [ ] `archlink.murtazapatel.dev` → Vercel (web app, docs, and, forwarded to FastAPI Cloud, the API and
      short links). The API keeps its FastAPI Cloud URL; no DNS record needed for it.

## 7. Email

- [ ] Create **`security@murtazapatel.dev`** and **`conduct@murtazapatel.dev`** (aliases or forwards).
      They're published in `SECURITY.md` and `CODE_OF_CONDUCT.md`.

## 8. Release secrets (GitHub → Settings → Secrets and variables → Actions)

- [ ] **`AUR_PUBLISHABLE_KEY`** — SSH key registered on your AUR account, to publish the `archlink`
      desktop package. First check that the name `archlink` is free on the AUR.
- [ ] Optional, for desktop auto-updates: run `pnpm --filter desktop tauri signer generate`, add
      **`TAURI_SIGNING_PRIVATE_KEY`** and **`TAURI_SIGNING_PRIVATE_KEY_PASSWORD`**, and commit the
      public key into `apps/desktop/src-tauri/tauri.conf.json`.
- [ ] Optional: Apple notarization / Windows code-signing certificates (unsigned builds work, but
      macOS and Windows show warnings).
- [ ] Later: a **crates.io** token if you want `cargo install archlink-cli` from crates.io.

## 9. Branding (one-off)

- [ ] Upload `branding/social/github-social.png` under GitHub → Settings → General → Social preview.
