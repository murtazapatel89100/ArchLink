# 0016 — One repository version, released by release-please

- **Status:** Accepted
- **Date:** 2026-12-03

## Context
The original plan versioned each app separately (`api-v*`, `desktop-v*`, `cli-v*`). ArchCalc, the first
Arch-suite app, uses a single version managed by release-please, and the API and clients ship together.

## Decision
- One version for the whole repo (`.release-please-manifest.json`), tags `vX.Y.Z`, one root `CHANGELOG.md`.
- release-please bumps every app's version via `extra-files` (desktop `package.json`, `Cargo.toml`,
  `tauri.conf.json`; API `pyproject.toml` and CLI `Cargo.toml` once they exist).
- Pre-1.0: `feat` bumps minor, `fix` bumps patch (`bump-minor-pre-major`).
- A release builds desktop bundles (Linux/Windows/macOS) and publishes the AUR package, mirroring ArchCalc.

## Consequences
- "ArchLink 0.4.0" means the same thing for every component; the API's `/health` version tells clients
  exactly which build they talk to.
- A docs-only or CLI-only change still produces a repo-wide version bump.
