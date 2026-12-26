# Security Policy

## Supported versions

Security fixes are released for the latest minor version of ArchLink. Please update to the newest
[release](https://github.com/murtazapatel89100/ArchLink/releases) before reporting.

| Version                | Supported          |
| ---------------------- | ------------------ |
| latest minor release   | :white_check_mark: |
| older releases         | :x:                |

## Reporting a vulnerability

Please **do not** report security vulnerabilities in public GitHub issues.

Report it privately through GitHub's [private vulnerability reporting](https://github.com/murtazapatel89100/ArchLink/security/advisories/new) (the repository's **Security** tab → **Report a vulnerability**). Include:

- the affected component (api / web / desktop / cli), version and platform,
- what an attacker could do,
- steps or a proof of concept to reproduce it.

We will acknowledge your report, keep you updated on progress, and credit you in the release notes if you'd like. Confirmed issues are fixed and released as quickly as possible.

## Scope

ArchLink is a self-hosted URL shortener: an API you run yourself plus web, desktop and CLI clients. Things we're particularly interested in:

- authentication bypass — admin key, API tokens, Google sign-in / PKCE flow,
- one user reading or changing another user's links, tokens or stats,
- open redirects or ways to create links that bypass validation or `BLOCKED_DOMAINS`,
- credential leaks from the desktop app or CLI (keychain, config files, logs, the webview),
- issues in the release artifacts or the AUR package.

Design-level notes: [docs/security-and-privacy.md](docs/security-and-privacy.md).
