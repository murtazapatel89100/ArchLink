# 0007 — Synchronous SQLModel + Alembic, SQLite fallback

- **Status:** Accepted
- **Date:** 2026-12-02

## Context
The brief requires SQLModel or SQLAlchemy, `DATABASE_URL`, and a SQLite fallback.

## Decision
- **SQLModel** (on SQLAlchemy 2.x) with **synchronous** sessions; FastAPI runs sync endpoints in its
  threadpool. Postgres via `psycopg` (v3).
- **Alembic** for migrations from day one; migrations must run on SQLite and Postgres.
- Any Postgres provider works (Neon, Supabase, FastAPI Cloud-provided, self-run).

## Alternatives considered
- Async SQLAlchemy — more complexity (async drivers, session scoping in background tasks) for no real
  gain at this scale.
- `SQLModel.metadata.create_all()` only — no safe path for schema changes after release.

## Consequences
Simple code and tests; if the redirect path ever needs more throughput, it can move to async in isolation.
