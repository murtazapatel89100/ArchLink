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
- [ ] **Branding page** (Google Auth Platform → Branding): application home page
      `https://archlink.murtazapatel.dev`, privacy policy `https://archlink.murtazapatel.dev/privacy`,
      terms of service `https://archlink.murtazapatel.dev/terms`, authorised domain `murtazapatel.dev`.
- [ ] Publish the consent screen when going live (until then only its test users can sign in).

Web, desktop and CLI all sign in through the API, so this is the only client needed (ADR-0013).

## 3. Decisions ✅

- [x] **Who can sign in:** anyone with a verified Google account (`AUTH_ALLOW_ANY_EMAIL=true`).
- [x] **Admins:** only `murtazapatel89100@gmail.com` (`ADMIN_EMAILS`).
- [x] **Guest links:** kept (7-day links without sign-in).

## 4. Hosting the API (FastAPI Cloud) ✅

- [x] **Database:** Neon project *ArchLink* (`soft-meadow-45986885`), AWS us-east-1, Postgres 18,
      pooled endpoint of the `production` branch. Migrations applied; schema matches the models.
- [x] **App:** `archlink` on FastAPI Cloud, live at `https://archlink.fastapicloud.dev`
      (`/health` → `database: ok`, Google sign-in on, dev sign-in off).
- [x] **Settings:** everything the API reads is copied from `.env.prod` (admin key, database URL and
      Google secret stored as secrets).
- [x] **Country stats:** visitors come through Vercel, whose `x-vercel-ip-country` header the web app
      forwards and the API reads by default (`GEO_COUNTRY_HEADERS`).
- [x] **Automatic deploys from GitHub:** CI deploys the API on pushes to `main` once the API tests and
      the stack smoke test pass (`FASTAPI_CLOUD_TOKEN`, `FASTAPI_CLOUD_APP_ID` in the repo's secrets).
      The deploy token expires on **2027-12-22**; re-run `cd apps/api && uv run fastapi cloud setup-ci --secrets-only`
      before then.

## 5. Hosting the web app (Vercel) ✅

- [x] **Project:** `archlink` (team *Murtaza Patel's projects*), Root Directory `apps/web`, Next.js,
      Node 24, functions in `iad1` (US East, next to the API and Neon).
- [x] **Settings:** `ARCHLINK_API_URL`, `APP_URL`, `SESSION_SECRET` (sensitive) from `.env.prod`, plus
      `ENABLE_EXPERIMENTAL_COREPACK=1` so the build uses the pinned pnpm.
- [x] **Live:** `https://archlink.murtazapatel.dev`. Checked: pages and docs load, the dashboard
      requires sign-in, a guest link made there redirects (307), and Google accepts the production callback.
- [x] **Automatic deploys:** the GitHub repo is connected; pushes to `main` deploy to production, and
      builds are skipped when neither `apps/web` nor `packages/api-client` changed.

## 6. DNS for murtazapatel.dev ✅

- [x] `murtazapatel.dev` uses Vercel's nameservers; `archlink.murtazapatel.dev` is attached to the
      `archlink` project and verified. The API keeps its FastAPI Cloud URL (no record needed).

## 7. Contact and reporting

- [x] **Security reports:** GitHub private vulnerability reporting is enabled (Security tab → *Report a
      vulnerability*); `SECURITY.md` and the docs point there. No security@ mailbox needed.
- [x] **Mail DNS for murtazapatel.dev:** ImprovMX MX records (`mx1`/`mx2.improvmx.com`) and SPF
      (`v=spf1 include:spf.improvmx.com ~all`) added on Vercel DNS. Resend's `send.` records are untouched.
- [ ] **Create the forwarding aliases:** sign up free at improvmx.com with your Gmail, add the domain
      `murtazapatel.dev` (it finds the records above), and create two aliases forwarding to
      `murtazapatel89100@gmail.com`:
      - `conduct@murtazapatel.dev` (named in `CODE_OF_CONDUCT.md`)
      - `abuse@murtazapatel.dev` (malicious-link reports, named in the web docs)
      - `privacy@murtazapatel.dev` (privacy and terms questions, named in `/privacy` and `/terms`)

## 8. Release secrets (GitHub → Settings → Secrets and variables → Actions)

- [ ] **`AUR_PUBLISHABLE_KEY`** — SSH key registered on your AUR account, to publish the `archlink`
      desktop package. First check that the name `archlink` is free on the AUR.
- [ ] Optional, for desktop auto-updates: run `pnpm --filter desktop tauri signer generate`, add
      **`TAURI_SIGNING_PRIVATE_KEY`** and **`TAURI_SIGNING_PRIVATE_KEY_PASSWORD`**, and commit the
      public key into `apps/desktop/src-tauri/tauri.conf.json`.
- [ ] Optional: Apple notarization / Windows code-signing certificates (unsigned builds work, but
      macOS and Windows show warnings).
- [ ] Later: a **crates.io** token if you want `cargo install archlink-cli` from crates.io.

## 9. Branding ✅

- [x] Social preview image uploaded on GitHub (`branding/social/github-social.png`).
