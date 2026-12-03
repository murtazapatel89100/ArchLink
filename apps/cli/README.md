# ArchLink CLI

`archlink` — manage an ArchLink server from your terminal. Rust, single binary.

```bash
archlink login                 # Google or token — your choice; both optional
archlink shorten https://example.com/long --alias promo --expires 7d --copy
archlink list
archlink stats promo
archlink expand promo          # no login needed
```

Full reference: [docs/cli.md](../../docs/cli.md).

## Build

```bash
cargo run -p archlink-cli -- --help
cargo install --path apps/cli
```
