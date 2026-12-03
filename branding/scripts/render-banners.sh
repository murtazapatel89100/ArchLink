#!/usr/bin/env bash
# Render branding/templates/*.html to PNGs in branding/social/ with headless Chromium.
# Usage: CHROME=/path/to/chrome branding/scripts/render-banners.sh
set -euo pipefail
cd "$(dirname "$0")/.."

CHROME="${CHROME:-$(command -v chromium || command -v google-chrome || command -v chrome-headless-shell || true)}"
if [ -z "$CHROME" ]; then
  echo "Set CHROME to a Chromium/Chrome binary (e.g. ~/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell)" >&2
  exit 1
fi
HEADLESS_FLAG="--headless=new"
[[ "$CHROME" == *headless-shell* ]] && HEADLESS_FLAG=""

render() { # template width height output scale
  "$CHROME" $HEADLESS_FLAG --no-sandbox --hide-scrollbars --allow-file-access-from-files \
    --force-device-scale-factor="$5" --window-size="$2,$3" --virtual-time-budget=3000 \
    --screenshot="$PWD/social/$4" "file://$PWD/templates/$1" >/dev/null 2>&1
  echo "social/$4"
}

render readme-dark.html 1600 400 readme-banner-dark.png 2
render readme-light.html 1600 400 readme-banner-light.png 2
render social.html 1280 640 github-social.png 1
render og.html 1200 630 og-image.png 1
render og.html 1200 600 twitter-image.png 1
