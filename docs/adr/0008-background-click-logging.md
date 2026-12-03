# 0008 — Log clicks with FastAPI BackgroundTasks

- **Status:** Accepted
- **Date:** 2026-12-02

## Context
Redirects must be fast; click analytics shouldn't add latency.

## Decision
The redirect route does one indexed lookup and returns `307`; a `BackgroundTask` (run after the response
is sent, same process) resolves country/device/referrer and writes the click with its own DB session.
It receives a plain dict of header values, not the `Request`.

## Alternatives considered
- Synchronous insert — adds a write to every redirect.
- External queue (Redis/RQ, Vercel Queues, etc.) — durable, but needs extra infrastructure for every self-hoster.

## Consequences
A click can be lost if the process dies in the milliseconds after responding; acceptable for analytics.
The logger is isolated in `services/clicks.py` so a queue can replace it later.
