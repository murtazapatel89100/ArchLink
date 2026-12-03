# 0015 — Storybook for desktop UI components

- **Status:** Accepted
- **Date:** 2026-12-03

## Context
The desktop UI has a component library (buttons, pills, charts, modals, shell) and screens driven by mock
data. Contributors should be able to work on UI without running Tauri, the API, or logging in.

## Decision
- Storybook 11 in `apps/desktop` with the community Solid framework `storybook-solidjs-vite`, addons
  `@storybook/addon-docs` and `@storybook/addon-a11y`. CSF 3 stories colocated as `*.stories.tsx`.
- A global decorator wraps every story in a `HashRouter` and the dark theme root.
- Window controls (`src/lib/window.ts`) no-op outside Tauri, so shell components render in Storybook.
- Scope: primitives, charts, shell, and screens with mock data. Full user flows stay in end-to-end tests.

## Alternatives considered
- Ladle — faster but React-only.
- Histoire — Vue/Svelte focused; Solid support unofficial.

## Consequences
`pnpm storybook` / `pnpm build-storybook`; the static build can be published as living design-system docs.
