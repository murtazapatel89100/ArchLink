# ArchLink Desktop

Tauri 2 app for Linux, macOS and Windows. **Solid 2** + Vite + Tailwind CSS v4 UI, Tabler icons
(`solid-icons`), Rust core.

> **Status:** UI implemented on **mock data** (`src/lib/mock-data.ts`). The `actions` in
> `src/lib/store.ts` are the seam where Tauri `invoke()` calls into `archlink-core` will be wired.

## Scripts

| Command                         | What it does                                                                 |
| ------------------------------- | ---------------------------------------------------------------------------- |
| `pnpm tauri dev`                | Run the desktop app (starts Vite on :1420)                                   |
| `pnpm dev`                      | UI only in the browser at http://localhost:1420 (window controls are no-ops) |
| `pnpm tauri build`              | Production bundles                                                           |
| `pnpm storybook`                | Component explorer at http://localhost:6006                                  |
| `pnpm build-storybook`          | Static Storybook in `storybook-static/`                                      |
| `pnpm typecheck`                | `tsc --noEmit`                                                               |
| `pnpm test` / `pnpm test:watch` | Vitest unit tests (jsdom)                                                    |
| `pnpm test:rust`                | `cargo test` for the Tauri crate                                             |
| `pnpm test:e2e`                 | Playwright end-to-end tests (fail on console errors / Solid diagnostics)     |
| `pnpm check` / `pnpm check:fix` | Biome lint + format check / apply fixes                                      |
| `pnpm format`                   | Biome format + `cargo fmt`                                                   |
| `pnpm lint:rust`                | `cargo fmt --check` + `cargo clippy -D warnings`                             |

System prerequisites: [docs/development.md](../../docs/development.md#prerequisites).

## Layout

```
src/
  index.tsx, App.tsx, routes.tsx   entry, shell layout, routes (HashRouter)
  styles/index.css                 design tokens (shared across the Arch suite) + Tailwind
  lib/                             store (state + actions), mock-data, toast, window controls, cn
  components/ui/                   primitives (Button, Modal, StatusPill, QrCodeCard, …) + stories
  components/charts/               Sparkline, ClicksAreaChart, DevicesDonutChart + stories
  components/shell/                TitleBar, Sidebar, CommandPalette, OfflineBanner, ToastViewport
  components/links/                CreateLinkForm
  screens/                         Login, Links, CreateLink, LinkDetail, Analytics, Tokens, Users, Settings, TrayPopover
  stories/                         Introduction (tokens), system states (404/410, banners, toasts)
src-tauri/                         Rust: frameless window, capabilities; IPC commands come later
```

Keyboard: `Ctrl/Cmd+K` command palette · `N` new link · `Ctrl+Shift+L` quick-shorten clipboard.

Decisions: [ADR-0014](../../docs/adr/0014-solidjs-desktop.md) (SolidJS), [ADR-0015](../../docs/adr/0015-storybook.md) (Storybook).
