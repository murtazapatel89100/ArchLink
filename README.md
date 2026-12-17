<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="branding/social/readme-banner-light.png">
    <img src="branding/social/readme-banner-dark.png" alt="ArchLink — short links, clear signals" width="100%">
  </picture>
</p>

# ArchLink

**ArchLink** is an open-source, self-hostable URL shortener with click analytics.
It ships as four apps that share one API contract:

| App | Path | Stack | Purpose |
|---|---|---|---|
| **API** | [`apps/api`](apps/api) | FastAPI · SQLModel · Alembic | Shortening, redirects, click logging, stats, auth |
| **Web** | [`apps/web`](apps/web) | Next.js (App Router) · Tailwind · shadcn/ui | Browser dashboard |
| **Desktop** | [`apps/desktop`](apps/desktop) | Tauri v2 · React · Vite · Rust | Native dashboard, tray, "shorten clipboard" shortcut |
| **CLI** | [`apps/cli`](apps/cli) | Rust · clap | `archlink` command for terminals and scripts |

> **Status:** planning / documentation phase — no application code yet. See [`docs/PLAN.md`](docs/PLAN.md).

## Features (v1)

- Shorten any `http(s)` URL with an optional **custom alias** and optional **expiry date**
- Collision-free **base62** short codes
- Fast **307 redirects**; clicks logged in a background task
- **Stats per link:** total clicks, clicks per day, top countries, device type, top referrers
- Paginated link list, delete, QR codes
- **Flexible auth** — pick what you need:
  - **Admin key** (required, env var) — simplest possible setup
  - **API tokens** (optional) — scoped, expiring, revocable; great for CLI and CI
  - **Sign in with Google** (optional) — multi-user, each user owns their links
- **Rate limiting** on link creation; CORS configurable
- Privacy by default: **raw IP addresses are never stored**
- Runs locally on **SQLite**, in production on **Postgres** (`DATABASE_URL`)

## Repository layout

```
ArchLink/
├── apps/
│   ├── api/              FastAPI backend
│   ├── web/              Next.js dashboard
│   ├── desktop/          Tauri desktop app
│   └── cli/              Rust CLI (`archlink`)
├── crates/
│   └── archlink-core/    Shared Rust client (CLI + desktop)
├── packages/
│   ├── api-client/       TypeScript client generated from OpenAPI
│   └── ui/               Shared React components (web + desktop)
├── branding/             Icon, logo tiles, banners and their sources
└── docs/                 Plan, architecture, API spec, ADRs, guides
```

## Documentation

| Doc | What's in it |
|---|---|
| [Plan & milestones](docs/PLAN.md) | Scope, build order, progress checklist |
| [Architecture](docs/architecture.md) | Components, auth model, request flows |
| [API specification](docs/api.md) | Every endpoint, schema, error code, auth flow |
| [CLI reference](docs/cli.md) | Commands, login methods, config, exit codes |
| [Data model](docs/data-model.md) | Tables, indexes, code generation, migrations |
| [Configuration](docs/configuration.md) | Every environment variable, per app |
| [Development guide](docs/development.md) | Prerequisites, running everything locally, testing |
| [Self-hosting & deployment](docs/self-hosting.md) | FastAPI Cloud, Google OAuth, Vercel, Docker, releases |
| [Security & privacy](docs/security-and-privacy.md) | What's stored, threat model |
| [Architecture Decision Records](docs/adr/README.md) | Why things are the way they are |
| [Glossary](docs/glossary.md) | Shared vocabulary |
| [Branding](branding/README.md) | Icon, banners, colours, usage rules |
| [Owner checklist](docs/OWNER-CHECKLIST.md) | Accounts, secrets and settings needed to go live |

## Quick start

**Everything with Docker** (Postgres + API + web):

```bash
cp .env.example .env        # fill in the secrets
docker compose up -d --build
# API + short links: http://localhost:8000   ·   web app: http://localhost:3000
```

**Or run the pieces locally:**

```bash
# API (SQLite, local sign-in without Google)
cd apps/api && cp .env.example .env && uv sync
AUTH_DEV_LOGIN=true uv run fastapi dev            # http://localhost:8000/docs

# Web
cd apps/web && cp .env.example .env.local && pnpm install && pnpm dev   # http://localhost:3000

# Desktop
cd apps/desktop && pnpm install && pnpm tauri dev

# CLI
cargo run -p archlink-cli -- --server http://localhost:8000 login
```

Full details: [`docs/development.md`](docs/development.md).

## Contributing

Contributions are welcome — read [CONTRIBUTING.md](CONTRIBUTING.md) and the
[Code of Conduct](CODE_OF_CONDUCT.md). Report vulnerabilities privately per [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
