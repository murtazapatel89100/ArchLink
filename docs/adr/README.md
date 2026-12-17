# Architecture Decision Records

Short documents recording *why* a significant decision was made. Format: [MADR](https://adr.github.io/madr/)-lite.

- One decision per file: `NNNN-kebab-title.md`, numbered sequentially, never renumbered.
- Status: `Proposed` → `Accepted` → (`Superseded by NNNN` | `Deprecated`).
- To change a decision, write a new ADR that supersedes the old one; don't rewrite history.
- Copy [`template.md`](template.md) to start.

| # | Title | Status |
|---|---|---|
| [0001](0001-monorepo.md) | Monorepo with pnpm + Turborepo, uv, and a Cargo workspace | Accepted |
| [0002](0002-api-prefix-and-root-redirect.md) | Management API under `/api/v1`, redirects at `/{code}` | Accepted |
| [0003](0003-shortcode-generation.md) | Random base62 codes guarded by a unique constraint | Accepted |
| [0004](0004-auth-model.md) | Auth: admin key + optional tokens + optional Google users | Accepted |
| [0005](0005-api-contract-openapi.md) | OpenAPI is the contract; generated TS client | Accepted |
| [0006](0006-desktop-remote-client-vite.md) | Desktop is a remote client with a React + Vite frontend | Partly superseded by 0014 |
| [0007](0007-sqlmodel-sync-alembic.md) | Synchronous SQLModel + Alembic, SQLite fallback | Accepted |
| [0008](0008-background-click-logging.md) | Log clicks with FastAPI BackgroundTasks | Accepted |
| [0009](0009-mit-license.md) | MIT license | Accepted |
| [0010](0010-privacy-no-raw-ip.md) | Never store raw IP addresses | Accepted |
| [0011](0011-rust-cli-shared-core.md) | Rust CLI sharing `archlink-core` with the desktop app | Accepted |
| [0012](0012-optional-api-tokens.md) | Optional scoped API tokens, stored hashed | Accepted |
| [0013](0013-google-sign-in-api-broker.md) | Google sign-in brokered by the API with PKCE | Accepted |
| [0014](0014-solidjs-desktop.md) | SolidJS for the desktop UI; share design tokens, not components | Accepted |
| [0015](0015-storybook.md) | Storybook for desktop UI components | Accepted |
| [0016](0016-single-version-release-please.md) | One repository version, released by release-please | Accepted |
| [0017](0017-guest-links.md) | Guest links without sign-in | Accepted |
