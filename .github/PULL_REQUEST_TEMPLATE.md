## Description

What does this change and why? Link the issue it fixes, if any.

Fixes # (issue number)

## Components

- [ ] api  - [ ] web  - [ ] desktop  - [ ] cli  - [ ] core  - [ ] docs / ci

## Type of change

- [ ] Bug fix (non-breaking change that fixes an issue)
- [ ] New feature (non-breaking change that adds functionality)
- [ ] Breaking change (API contract, stored data or config changes)
- [ ] Documentation only

## Screenshots / recordings

For UI changes, before and after (Storybook links welcome).

## Checklist

- [ ] The title follows Conventional Commits (`feat:`, `fix:`, `docs:`, …) — it becomes the changelog entry
- [ ] `pnpm check`, `pnpm typecheck`, `pnpm test` and `pnpm test:e2e` pass in `apps/desktop` (if the desktop changed)
- [ ] `pnpm lint`, `pnpm typecheck` and `pnpm build` pass in `apps/web` (if the web app changed)
- [ ] `cargo fmt -- --check` and `cargo clippy --workspace --all-targets --all-features -- -D warnings` pass (if Rust changed)
- [ ] Stories added or updated for new/changed UI components
- [ ] Docs updated (`docs/api.md`, `docs/configuration.md`, `docs/cli.md` as relevant)
- [ ] ADR added if this changes an architectural decision
- [ ] No secrets, tokens or `.env` contents committed
