# Contributing to ArchLink

Thanks for considering a contribution! Bug reports, features, docs and design polish all help.

## Ways to contribute

- **Report a bug** with the [Bug report](https://github.com/murtazapatel89100/ArchLink/issues/new?template=bug_report.yml) form. Include the component (api / web / desktop / cli), version, OS and steps to reproduce.
- **Suggest a feature** with the [Feature request](https://github.com/murtazapatel89100/ArchLink/issues/new?template=feature_request.yml) form. Explain *why* it would help other people too.
- **Send a pull request** for a fix or feature — for anything large, open an issue first so we can agree on the approach. Architecture changes need an [ADR](docs/adr/README.md).
- **Improve the docs** in [`docs/`](docs).

## Development setup

You need [Node.js](https://nodejs.org/) 22.12+ (CI uses 26 LTS), [pnpm](https://pnpm.io/) 12, the [Rust toolchain](https://rustup.rs/), the [Tauri prerequisites](https://tauri.app/start/prerequisites/) for your OS and, for the API, Python 3.12+ with [uv](https://docs.astral.sh/uv/).

```bash
git clone https://github.com/<you>/ArchLink.git
cd ArchLink
pnpm hooks:install                     # pre-commit checks (Biome, rustfmt, clippy)

cd apps/desktop && pnpm install
pnpm tauri dev                         # desktop app
pnpm storybook                         # component explorer (http://localhost:6006)
```

The repository is a monorepo — see the [README](README.md#repository-layout) and
[`docs/development.md`](docs/development.md). The desktop app is Tauri + **SolidJS**: use Solid primitives
(`createSignal`, `createMemo`, two-phase `createEffect`, `onSettled`) — this is **Solid 2**, not 1.x and not
React; see `node_modules/solid-js/CHEATSHEET.md`. Keep network/system access in Rust.

## Making a change

1. **Branch** from `main` (`feat/…`, `fix/…`, `docs/…`).
2. **Code** following the existing style. UI components get a `*.stories.tsx` next to them.
3. **Check** — these are exactly what CI runs, and all must pass:

   ```bash
   # in apps/desktop/
   pnpm check            # Biome lint + format (pnpm check:fix to auto-fix)
   pnpm typecheck
   pnpm test             # Vitest unit tests (*.test.ts next to the code)
   pnpm test:e2e         # Playwright end-to-end tests (first run: pnpm exec playwright install chromium)
   pnpm build-storybook

   # in apps/desktop/src-tauri/
   cargo fmt -- --check
   cargo clippy --workspace --all-targets --all-features -- -D warnings
   cargo test

   # in apps/web/
   pnpm lint && pnpm typecheck && pnpm build
   ```

   CI only runs the jobs for the apps your change touches.

4. **Docs** — if users or API clients will notice the change, update the relevant page in [`docs/`](docs).
5. **Commit** using [Conventional Commits](https://www.conventionalcommits.org/), e.g.
   `feat(desktop): add QR download`, `fix(api): return 410 for expired links`, `docs: explain tokens`.
   Scopes: `api` `web` `desktop` `cli` `core` `docs` `ci`. Versions and the [changelog](CHANGELOG.md) are
   generated from these by release-please, so the prefix matters.
6. **Open a pull request** against `main` and fill in the template. The **PR title** must follow
   Conventional Commits too (checked by the `pr-title` workflow) — PRs are squash-merged, so the title is
   what lands in the changelog. CI and CodeQL must be green before merging.

## Releases

Maintainers merge the release PR that release-please keeps open on `main`. That tags `vX.Y.Z`, updates
`CHANGELOG.md` and every app's version, builds desktop bundles for Linux, Windows and macOS, attaches
them to the GitHub release and publishes the AUR package.

## Code of Conduct

By participating you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).

## Security

Please report vulnerabilities privately as described in [SECURITY.md](SECURITY.md), not in public issues.
