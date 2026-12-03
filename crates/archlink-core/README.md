# archlink-core

Shared Rust library used by the CLI and the desktop app.

- `Client` — async `reqwest` client for every ArchLink API endpoint
- `types` — serde models mirroring the API schemas
- `error` — `ApiError { status, code, detail }`
- `oauth` — PKCE (S256), loopback listener, `oob` flow for Google sign-in via the API
- `duration` — parse `7d` / `2h` / RFC 3339 for expiries

Deliberately **no** keychain, config-file or terminal/UI code — those live in each app.
See [ADR-0011](../../docs/adr/0011-rust-cli-shared-core.md).
