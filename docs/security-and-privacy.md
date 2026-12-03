# Security & Privacy

## Data stored

| Data | Stored | Notes |
|---|---|---|
| Target URLs, codes, expiry | yes | |
| Click: time, country, device class, referrer host | yes | |
| Click: IP address, full user agent, full referrer, cookies | **no** | [ADR-0010](adr/0010-privacy-no-raw-ip.md) |
| Users (Google only): email, name, avatar URL, Google `sub` | yes | only when Google sign-in is enabled |
| Google access/refresh tokens | **no** | used once during sign-in, then discarded |
| API & session tokens | SHA-256 hash only | plaintext shown once |

## Threat model & mitigations

| Threat | Mitigation |
|---|---|
| Stolen admin key | Long random key; constant-time compare; never logged; prefer scoped tokens for day-to-day use |
| Stolen token | Scopes, expiry, revocation, `last_used_at` for detection; hashed at rest |
| Credential exposure in browser | Web: credential only in encrypted httpOnly cookie, API called server-side. Desktop: calls from Rust, key in OS keychain |
| Credential on disk (CLI) | OS keychain by default; plaintext config only when no keychain, enforced `0600` + warning |
| OAuth code interception / open redirect | PKCE S256 required; strict `redirect_uri` allowlist; single-use 60 s codes; `state` + `nonce` |
| Unauthorized Google accounts | Allowlist (emails/domains), fail closed; `email_verified` required; `google_sub` as identity |
| Account removal | Admin can disable a user → all their tokens rejected immediately |
| Phishing / malware via short links | Creation is authenticated; `BLOCKED_DOMAINS`; rate limits; links deletable; `archlink expand` / `HEAD` lets anyone preview a target |
| Code enumeration | Random CSPRNG codes ([ADR-0003](adr/0003-shortcode-generation.md)); members get 404 on others' links |
| Brute-forcing credentials | Rate limit on `/api/v1/auth/*`; 190-bit tokens |
| Redirect to dangerous schemes | Only `http`/`https` targets accepted |
| SQL injection | ORM / bound parameters only |
| CSRF on web dashboard | Server Actions (origin-checked by Next.js) + `SameSite=Lax` cookie |
| Desktop webview compromise | Tauri capabilities restrict IPC to listed commands; strict CSP; no remote content loaded |
| Supply chain | Lockfiles committed (`uv.lock`, `pnpm-lock.yaml`, `Cargo.lock`); Dependabot; `cargo audit`, `pip-audit`, `pnpm audit` in CI |

## Security headers (API & web)

`Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
`X-Frame-Options: DENY` (web), CSP on the web dashboard.

## Reporting

See [SECURITY.md](../SECURITY.md).
