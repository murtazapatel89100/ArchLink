# 0006 — Desktop is a remote client with a React + Vite frontend

- **Status:** Accepted; frontend-stack part superseded by [0014](0014-solidjs-desktop.md)
- **Date:** 2026-12-02

## Context
The desktop app could embed its own server/database (offline mode) or act as a client of an ArchLink
server. Short links are only useful when publicly reachable, which a laptop isn't.

## Decision
- The desktop app is a **client** of one or more ArchLink servers (profiles). Pointing it at
  `http://localhost:8000` covers local use.
- Frontend: **React + Vite**, sharing components from `packages/ui`. Not Next.js — Tauri needs a static
  bundle and the web app relies on server-side features.
- All HTTP goes through Rust (`archlink-core`), never the webview.

## Alternatives considered
- Embedded offline server — links wouldn't resolve for anyone else; doubles the backend surface.
- Next.js static export — loses Server Components/Actions the web app depends on.

## Consequences
Two thin app shells (Next.js, Vite) over one component library; components in `packages/ui` must not import `next/*`.
