# ArchLink Desktop

Tauri 2 app for Linux, macOS and Windows. **Solid 2** + Vite + Tailwind CSS v4 UI, Tabler icons
(`solid-icons`), Rust core.

> **Status:** connected to the ArchLink API. Inside Tauri, every action in `src/lib/store.ts` calls a
> Rust command (`src-tauri/src/commands.rs`) that talks to the server through `archlink-core`. In the
> browser (`pnpm dev`), Storybook, Vitest and Playwright there is no Tauri runtime, so the same actions
> fall back to the mock data in `src/lib/mock-data.ts`.

## How it talks to the server

- **No HTTP in the webview.** `src/lib/api.ts` has typed `invoke()` wrappers plus adapters that turn
  API responses into the UI types. Command errors arrive as `{ status, code, detail }` and are thrown
  as `ApiError`; screens show them as toasts (409 and 429 have their own states in the create form).
- **Server profiles** (`id`, `name`, `base_url`, which one is active) are stored with
  `tauri-plugin-store` in `profiles.json` in the app data directory.
- **Credentials** (API token, admin key or Google session token) live in the OS keychain under the
  service `dev.murtazapatel.archlink`, account = profile id. They never reach the webview.
- **Google sign-in** opens the system browser for the API's authorize URL (PKCE + a loopback
  redirect on `127.0.0.1`, 5-minute timeout) and exchanges the one-time code for a session named
  "ArchLink desktop on <host>". When the server has no Google client but development sign-in is on,
  the same button uses the dev provider.
- On start-up the app loads the profiles and calls `whoami` with the stored credential; if that
  works it goes straight to the links, otherwise to the login screen.

Commands: `list_profiles`, `save_profile`, `delete_profile`, `set_active_profile`, `auth_features`,
`health`, `login_token`, `login_google`, `logout`, `whoami`, `delete_account`, `list_links`,
`get_link`, `create_link`, `delete_link`, `get_stats`, `get_overview`, `list_tokens`, `create_token`,
`revoke_token`, `list_users`, `set_user_disabled`.

To try it against a local API:

```bash
cd apps/api && ARCHLINK_API_KEY=dev-admin-key-0123456789 AUTH_DEV_LOGIN=true uv run fastapi dev
cd apps/desktop && pnpm tauri dev                          # sign in with server http://localhost:8000
```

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
  lib/                             store (state + actions), api (invoke wrappers + adapters),
                                   mock-data, toast, window controls, cn
  components/ui/                   primitives (Button, Modal, StatusPill, QrCodeCard, …) + stories
  components/charts/               Sparkline, ClicksAreaChart, DevicesDonutChart + stories
  components/shell/                TitleBar, Sidebar, CommandPalette, OfflineBanner, ToastViewport
  components/links/                CreateLinkForm
  screens/                         Login, Links, CreateLink, LinkDetail, Analytics, Tokens, Users, Settings, TrayPopover
  stories/                         Introduction (tokens), system states (404/410, banners, toasts)
src-tauri/                         Rust: frameless window, capabilities, commands.rs (IPC over archlink-core)
```

Keyboard: `Ctrl/Cmd+K` command palette · `N` new link · `Ctrl+Shift+L` quick-shorten clipboard.

Decisions: [ADR-0014](../../docs/adr/0014-solidjs-desktop.md) (SolidJS), [ADR-0015](../../docs/adr/0015-storybook.md) (Storybook).
