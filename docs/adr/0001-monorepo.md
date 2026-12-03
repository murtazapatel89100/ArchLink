# 0001 — Monorepo with pnpm + Turborepo, uv, and a Cargo workspace

- **Status:** Accepted (default chosen during planning; revisit if contributors prefer split repos)
- **Date:** 2026-12-02

## Context
Five deliverables (API, web, desktop, CLI, shared libraries) must stay in lock-step with one API contract.

## Decision
One repository:
- **JS/TS:** pnpm workspaces + Turborepo (`apps/web`, `apps/desktop`, `packages/*`).
- **Python:** `apps/api` managed by **uv** (`pyproject.toml`, `uv.lock`).
- **Rust:** a root **Cargo workspace** with `crates/archlink-core`, `apps/cli`, `apps/desktop/src-tauri`.

## Alternatives considered
- Separate repos — contract changes need coordinated PRs across repos; rejected.
- Nx — heavier than needed.
- Poetry / pip-tools — uv is faster and handles Python installs too.

## Consequences
- One PR can change API + clients atomically; CI uses path filters to run only affected jobs.
- Contributors need Node, pnpm, Python/uv and Rust installed for full builds (documented in development.md).
