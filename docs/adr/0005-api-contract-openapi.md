# 0005 — OpenAPI is the contract; generated TS client

- **Status:** Accepted
- **Date:** 2026-12-02

## Context
Web, desktop UI, desktop Rust core and CLI all consume the API. Hand-maintained types drift.

## Decision
- FastAPI's generated OpenAPI schema is the source of truth. A script exports it without starting a server.
- `packages/api-client` is generated with `openapi-typescript` and wrapped with `openapi-fetch`.
- Rust types in `archlink-core` are hand-written serde structs, verified by contract tests that
  deserialize the schema's examples.
- CI regenerates everything and fails on any diff.

## Alternatives considered
- Hand-written TS types — drift.
- Rust codegen (progenitor / openapi-generator) — output is verbose and awkward to wrap; revisit if the
  API grows a lot.

## Consequences
API changes require running `pnpm gen:client` and committing the result; reviewers see contract changes
explicitly in the diff.
