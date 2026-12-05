# ArchLink Web

The hosted ArchLink web app (Next.js 16, React 19, Tailwind CSS 4, Fumadocs): landing page with a guest
shortener, product docs, and the signed-in dashboard.

> **Status:** UI only — **everything is mocked**. "Continue with Google" sets a mock session cookie; links,
> stats and tokens come from `src/lib/mock-data.ts` and are kept in `localStorage`. Nothing talks to the
> ArchLink API yet.

## Two ways to use it

|                           | Guest (no sign-in)       | Free account (Google)                         |
| ------------------------- | ------------------------ | --------------------------------------------- |
| Create links              | Yes — random 7-char code | Unlimited, custom aliases                     |
| Expiry                    | Always 7 days            | Never, or a date you pick                     |
| Stats                     | None                     | Clicks per day, countries, devices, referrers |
| API tokens, desktop & CLI | —                        | Yes                                           |

## Routes

| Route        | What                                                                                   |
| ------------ | -------------------------------------------------------------------------------------- |
| `/`          | Landing page + guest shortener + recent guest links (this browser only)                |
| `/docs/*`    | Product docs (MDX in `content/docs`)                                                   |
| `/login`     | Mock Google sign-in                                                                    |
| `/dashboard` | Links · `/new` create · `/links/[code]` stats · `/analytics` · `/tokens` · `/settings` |

`src/proxy.ts` sends signed-out visitors from `/dashboard/*` to `/login?next=…`.

## Scripts

| Command                     | What it does                                                       |
| --------------------------- | ------------------------------------------------------------------ |
| `pnpm dev`                  | Dev server on http://localhost:3000                                |
| `pnpm build` / `pnpm start` | Production build / serve                                           |
| `pnpm lint`                 | Biome                                                              |
| `pnpm typecheck`            | `next typegen && tsc --noEmit`                                     |
| `pnpm test:e2e`             | Playwright against a production build (desktop + mobile viewports) |

## Layout

```
content/docs/        docs pages (MDX) + meta.json ordering
src/app/             (marketing) landing · docs · login · dashboard · SEO files
src/components/      ui/ primitives · charts/ · marketing/ · dashboard/ · icons.tsx (Tabler)
src/lib/             mock-data · store (persisted) · guest-links · auth (mock) · site config
```

Design tokens match the desktop app (`apps/desktop/src/styles/index.css`); dark is the default theme.
