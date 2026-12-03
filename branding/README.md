# ArchLink branding

ArchLink is the second app in the **Arch suite** (after ArchCalc). Every suite icon is a dark squircle
with one neon line-art symbol (node dots at the vertices) in a violet → cyan gradient; ArchLink's symbol
is two interlocking links with an up-right arrow — *a short link being sent*.

<p align="center"><img src="logo/tile-256.png" width="128" alt="ArchLink icon"></p>

## Files

| Path | What | Used by |
|---|---|---|
| `source/icon-master.png` | Master app icon, 1254² RGBA, transparent padding | everything below |
| `source/banner-bg-dark.png`, `banner-bg-light.png` | Banner background art (no text), 1983×793 | banner templates |
| `source/app-links-1440.png` | Desktop Links screen capture for marketing images | social / OG templates |
| `icons/icon-1024.png` | Icon at 1024², input for `pnpm tauri icon` | `apps/desktop/src-tauri/icons/*` |
| `icons/icon-192.png`, `icon-512.png` | PWA / web manifest icons | web app, desktop favicon |
| `icons/apple-touch-icon.png` | 180², opaque | web app |
| `icons/favicon.ico` | 16/32/48 | desktop `public/`, web app |
| `logo/tile-{64,128,256,512}.png` | Icon tile cropped tight (no padding) | in-app logo (`ArchLogoTile`), docs |
| `social/readme-banner-dark.png`, `-light.png` | README banner 1600×400 @2x | root `README.md` |
| `social/github-social.png` | 1280×640 | GitHub → Settings → Social preview |
| `social/og-image.png`, `twitter-image.png` | 1200×630 / 1200×600 | web app metadata |
| `templates/*.html`, `banner.css` | Banner layouts (text over the background art) | `scripts/render-banners.sh` |
| `fonts/` | Inter and JetBrains Mono variable (SIL OFL 1.1) | banner templates |

## Regenerating

```bash
# Desktop app icons (all platforms) from the master
cd apps/desktop && pnpm tauri icon ../../branding/icons/icon-1024.png   # then delete icons/android, icons/ios

# Banners / social images (needs a Chromium; Playwright's headless shell works)
CHROME=~/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell \
  branding/scripts/render-banners.sh
```

Edit copy or layout in `templates/`, never in the PNGs. Refresh `source/app-links-1440.png` when the UI
changes (run `pnpm dev` in `apps/desktop`, capture `#/links` at 1440×800).

## Colours & type

| Token | Dark | Light |
|---|---|---|
| Background | `#0B0F14` | `#FAFAFA` |
| Surface | `#111827` | `#FFFFFF` |
| Border | `#2A3441` | `rgba(9,9,11,0.08)` |
| Accent | `#22D3EE` | `#0891B2` |
| Brand gradient | `#8B5CF6 → #22D3EE` | `#7C3AED → #0891B2` |

Wordmark: **Arch** in text colour + **Link** in the brand gradient, Inter SemiBold, tracking −3.5%.
Tagline: *Short links, clear signals.* · UI type: Inter; code/URLs: JetBrains Mono.
Source of truth for UI tokens: `apps/desktop/src/styles/index.css`.

## Rules

- Keep clear space around the icon of at least ¼ of its width; minimum size 16 px.
- Don't recolour, rotate, outline or add effects to the icon; don't put it on busy photos.
- Don't use a triangle "A"/"Λ" or anything that resembles the Arch Linux logo, and don't imply affiliation
  with Arch Linux.

Assets © 2026 Murtaza Hakem Patel, released with the project under the [MIT license](../LICENSE).
Fonts in `fonts/` are © their authors under the SIL Open Font License 1.1.
