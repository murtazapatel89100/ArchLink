#!/usr/bin/env bash
# Full-stack smoke test against a running ArchLink (docker compose or local).
#   API_URL=http://localhost:8000 WEB_URL=http://localhost:3000 ARCHLINK_API_KEY=… scripts/smoke.sh
set -euo pipefail

API_URL="${API_URL:-http://localhost:8000}"
WEB_URL="${WEB_URL:-http://localhost:3000}"
KEY="${ARCHLINK_API_KEY:?set ARCHLINK_API_KEY}"

# Fetch the whole body before searching it: with pipefail, `curl | grep -q` fails when grep exits early
# and curl is still writing a large page (SIGPIPE, exit 23).
has() { local body; body=$(curl -fsS "$1") && grep -q -- "$2" <<<"$body"; }
ALIAS="smoke-$(date +%s)"
pass() { printf '  \033[32m✓\033[0m %s\n' "$1"; }
fail() { printf '  \033[31m✗\033[0m %s\n' "$1"; exit 1; }

echo "Smoke testing $API_URL and $WEB_URL"

for i in $(seq 1 60); do curl -fsS "$API_URL/health" >/dev/null 2>&1 && break; sleep 2; done
has "$API_URL/health" '"database":"ok"' && pass "API healthy, database reachable" || fail "API health"

code=$(curl -fsS -X POST "$API_URL/api/v1/links" -H "X-API-Key: $KEY" -H 'Content-Type: application/json' \
  -d "{\"url\":\"https://example.com/smoke\",\"alias\":\"$ALIAS\"}" | python3 -c 'import json,sys; print(json.load(sys.stdin)["code"])')
[ "$code" = "$ALIAS" ] && pass "created /$ALIAS" || fail "create link"

read -r status location < <(curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' -A 'Mozilla/5.0 (iPhone; Mobile)' "$API_URL/$ALIAS")
[ "$status" = 307 ] && [ "$location" = "https://example.com/smoke" ] && pass "307 → $location" || fail "redirect ($status $location)"

sleep 1
clicks=$(curl -fsS "$API_URL/api/v1/links/$ALIAS/stats?days=7" -H "X-API-Key: $KEY" | python3 -c 'import json,sys; print(json.load(sys.stdin)["total_clicks"])')
[ "$clicks" = 1 ] && pass "click recorded in stats" || fail "stats (total_clicks=$clicks)"

guest=$(curl -fsS -X POST "$API_URL/api/v1/links/guest" -H 'Content-Type: application/json' -d '{"url":"https://example.com/guest"}' \
  | python3 -c 'import json,sys; print(json.load(sys.stdin)["expires_at"])')
[ -n "$guest" ] && pass "guest link expires $guest" || fail "guest link"

curl -fsS -X DELETE "$API_URL/api/v1/links/$ALIAS" -H "X-API-Key: $KEY" -o /dev/null && pass "deleted /$ALIAS" || fail "delete"

for i in $(seq 1 60); do curl -fsS "$WEB_URL/" >/dev/null 2>&1 && break; sleep 2; done
has "$WEB_URL/" "ArchLink" && pass "web home page" || fail "web home page"
has "$WEB_URL/docs" "Introduction" && pass "web docs" || fail "web docs"
[ "$(curl -s -o /dev/null -w '%{http_code}' "$WEB_URL/dashboard")" = 307 ] && pass "dashboard requires sign-in" || fail "dashboard guard"


# One host: the web app forwards /api/* and short codes to the API.
web_code=$(curl -fsS -X POST "$WEB_URL/api/v1/links" -H "X-API-Key: $KEY" -H 'Content-Type: application/json' \
  -d '{"url":"https://example.com/via-web"}' | python3 -c 'import json,sys; print(json.load(sys.stdin)["code"])')
[ -n "$web_code" ] && pass "created /$web_code through the web host" || fail "create through the web host"
read -r status location < <(curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' "$WEB_URL/$web_code")
[ "$status" = 307 ] && [ "$location" = "https://example.com/via-web" ] && pass "web host 307 → $location" || fail "web host redirect ($status $location)"
[ "$(curl -s -o /dev/null -w '%{http_code}' "$WEB_URL/no-such-link")" = 404 ] && pass "unknown code → web 404 page" || fail "web host 404"

echo "All smoke checks passed."
