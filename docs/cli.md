# ArchLink CLI (`archlink`)

A single static binary, written in Rust, for managing an ArchLink server from the terminal and scripts.
It shares its HTTP client and types with the desktop app via the `archlink-core` crate
([ADR-0011](adr/0011-rust-cli-shared-core.md)).

## Install

```bash
# Prebuilt binaries (Linux x86_64, macOS arm64, Windows x86_64) with SHA-256 checksums:
#   https://github.com/murtazapatel89100/ArchLink/releases/latest
cargo install --git https://github.com/murtazapatel89100/ArchLink archlink-cli   # or from source
# crates.io and AUR packages are planned.
```

## Authentication — token *or* Google, both optional

| Situation | What works |
|---|---|
| No credential at all | `archlink expand <code>`, `archlink health` |
| API token (`alk_…`) | Everything its scopes allow (no `token` commands) |
| Google sign-in (session `als_…`) | Everything the user may do, including managing their own tokens |
| Admin key | Everything |

### Login methods

```bash
archlink login                      # asks: "Sign in with Google" or "Paste a token / admin key"
archlink login --with-token         # hidden prompt for a token or admin key (or pipe it on stdin)
archlink login --google             # opens browser; loopback redirect to 127.0.0.1:<random port>
archlink login --google --no-browser   # headless/SSH: prints a URL, you paste back the one-time code
```

The interactive picker only offers Google when the server reports it enabled
(`GET /api/v1/auth/features`). The Google flow is authorization-code + PKCE against the ArchLink API
([api.md](api.md#google-sign-in-optional)); the CLI never sees a Google credential, only the resulting
ArchLink session token, which is stored exactly like a pasted token. `archlink logout` revokes a session
token server-side before deleting it locally.

### Credential resolution order

1. `--token <value>` flag
2. `ARCHLINK_TOKEN` environment variable
3. OS keychain entry for the active profile (service `dev.murtazapatel.archlink.cli`, account = profile name)
4. `token` field in the config file — **only** used when no keychain is available (headless servers,
   CI); the CLI warns and requires the file to be mode `0600`

The first one found wins. `--token` and `ARCHLINK_TOKEN` are never written to disk.

### Server resolution order

`--server` → `ARCHLINK_SERVER` → active profile's `server` → error with a hint to run `archlink login`.

## Configuration

Path: `$XDG_CONFIG_HOME/archlink/config.toml` (Linux), `~/Library/Application Support/dev.murtazapatel.archlink/config.toml`
(macOS), `%APPDATA%\archlink\config.toml` (Windows).

```toml
active_profile = "home"

[profiles.home]
server = "https://go.example.com"

[profiles.local]
server = "http://localhost:8000"
# token = "alk_..."   # only if no keychain; prefer `archlink login`
```

## Commands

Global flags: `--server <url>`, `--token <t>`, `--profile <name>`, `--json`, `--no-color`, `-q/--quiet`.

Environment: `ARCHLINK_SERVER`, `ARCHLINK_TOKEN`, `ARCHLINK_PROFILE`, `NO_COLOR`, plus
`ARCHLINK_CONFIG` (config file path) and `ARCHLINK_NO_KEYRING=1` (store the credential in the config
file instead of the keychain — for CI and headless boxes).

| Command | Description | Needs scope |
|---|---|---|
| `archlink login [--with-token [T] \| --google [--no-browser]] [--server URL] [--profile NAME]` | Sign in, validate via `/auth/me`, store in keychain | — |
| `archlink logout [--profile NAME]` | Revoke (if session) and remove the stored credential | — |
| `archlink whoami` | Server, profile, credential kind, user, scopes | any |
| `archlink profile list \| use NAME \| add NAME --server URL \| remove NAME` | Manage profiles | — |
| `archlink shorten URL [--alias A] [--expires WHEN] [--copy] [--qr]` | Create a short link. `WHEN` = relative (`30m`, `2h`, `7d`, `4w`), a date (`2027-01-31`) or RFC 3339 | `links:write` |
| `archlink shorten URL --guest` | Create a guest link without signing in (expires after 7 days, no stats) | — |
| `archlink list [--page N] [--size N] [--search Q] [--all]` | Paginated table; `--all` walks every page | `links:read` |
| `archlink info CODE` | Details of one link | `links:read` |
| `archlink stats CODE [--days N]` | Totals, sparkline per day, top countries/devices/referrers | `stats:read` |
| `archlink delete CODE [--yes]` | Delete (asks for confirmation unless `--yes`) | `links:write` |
| `archlink open CODE` | Open the short link in the browser | — |
| `archlink expand CODE_OR_URL` | Show where a short link points (uses `HEAD`, doesn't count a click) | — |
| `archlink health` | Server health | — |
| `archlink token create --name N [--scopes a,b] [--expires WHEN]` | Create an API token; prints the secret once | Google session or admin key |
| `archlink token list` | List your tokens (admins: all) | Google session or admin key |
| `archlink token revoke ID` | Revoke a token | Google session or admin key |
| `archlink completions bash\|zsh\|fish\|powershell` | Shell completion script | — |

Default token scopes for `token create`: `links:read,links:write,stats:read`.

### Examples

```bash
archlink login --server https://go.example.com          # paste token when prompted
archlink shorten https://example.com/very/long --alias promo --expires 30d --copy
archlink list --json | jq '.items[].short_url'
archlink stats promo --days 7
ARCHLINK_TOKEN=alk_xxx archlink list                    # CI / one-off, nothing stored
```

## Output

- Human mode: colored tables (`comfy-table`), disabled automatically when stdout isn't a TTY or `NO_COLOR` is set.
- `--json`: the exact API response body, one JSON document on stdout — stable for scripting.
- Errors go to stderr as `error: <detail> (<code>)`.

### Exit codes

| Code | Meaning |
|---|---|
| 0 | Success |
| 1 | Unexpected / network error |
| 2 | Usage error (bad flags) |
| 3 | Not authenticated / forbidden (401, 403) |
| 4 | Not found / expired (404, 410) |
| 5 | Conflict (409) |
| 6 | Validation error (422) |
| 7 | Rate limited (429) |

## Crates

`clap` (derive + completions), `archlink-core` (reqwest client, types, errors, PKCE + loopback OAuth helper), `keyring`, `directories`,
`toml`/`serde`, `comfy-table`, `owo-colors`, `dialoguer` (hidden prompt, confirm), `arboard` (clipboard),
`qrcode` (terminal QR), `open`, `humantime`.
