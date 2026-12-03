# 0014 — SolidJS for the desktop UI; share design tokens, not components

- **Status:** Accepted (supersedes the "React + Vite" and shared-`packages/ui` parts of [0006](0006-desktop-remote-client-vite.md))
- **Date:** 2026-12-03

## Context
ADR-0006 planned a React + Vite desktop frontend sharing `packages/ui` with the Next.js web app. The
desktop app was scaffolded with **SolidJS**, matching ArchCalc (the first Arch-suite app).

## Decision
- Desktop frontend: Tauri 2 + **SolidJS** + Vite + Tailwind CSS v4, `@solidjs/router` (HashRouter),
  `lucide-solid`, fonts bundled via Fontsource.
- React components cannot be shared between Next.js and Solid, so `packages/ui` is **not** shared with the
  desktop. What is shared across ArchLink web, desktop and the wider Arch suite are **design tokens**: the CSS
  custom properties in `apps/desktop/src/styles/index.css` (`--app-bg`, `--accent`, `--brand-from/to`, …).
  Extract them into a `packages/tokens` CSS file when the web app is built.
- The remote-client architecture from ADR-0006 (Rust core does all HTTP, profiles + keychain) is unchanged.

## Consequences
- Desktop components are written once in Solid; the web dashboard reimplements the same design in React
  against the same tokens. Visual parity is checked via Storybook ([0015](0015-storybook.md)).
- Desktop matches ArchCalc's stack, so patterns and contributors transfer between suite apps.
