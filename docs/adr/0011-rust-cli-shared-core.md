# 0011 — Rust CLI sharing `archlink-core` with the desktop app

- **Status:** Accepted
- **Date:** 2026-12-02

## Context
A CLI was added to the scope. Candidates: Python (Typer, reusing API schemas), Node, Rust.

## Decision
Write the CLI in **Rust** (`apps/cli`, binary `archlink`) on top of a shared library crate
`crates/archlink-core` (HTTP client, types, errors, PKCE/loopback OAuth). The Tauri backend uses the same crate.

## Alternatives considered
- Python/Typer — needs a Python runtime on every user machine; duplicates the desktop's client logic.
- Node — same runtime problem; no reuse with the Rust desktop core.

## Consequences
- One static binary per platform; distributable via GitHub Releases, crates.io, and the AUR.
- The HTTP client is written and tested once for two apps.
- `archlink-core` must stay UI-agnostic (no keychain, no config file, no printing).
