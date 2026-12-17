# ArchLink API

FastAPI service: links, public redirects with background click logging, stats, guest links, scoped API
tokens and (optionally) Google sign-in. Python 3.14, SQLModel on SQLAlchemy 2, Alembic, uv.

- Spec: [docs/api.md](../../docs/api.md) · Data model: [docs/data-model.md](../../docs/data-model.md)
- Config: [docs/configuration.md](../../docs/configuration.md#api-appsapi)

## Run

```bash
cp .env.example .env            # set ARCHLINK_API_KEY
uv sync
uv run alembic upgrade head     # SQLite by default (./archlink.db)
uv run fastapi dev              # http://localhost:8000/docs
```

## Test

```bash
uv run pytest                                   # SQLite in memory, coverage ≥ 90 %
TEST_DATABASE_URL=postgresql+psycopg://… uv run pytest   # same suite on Postgres
uv run ruff check . && uv run ruff format --check . && uv run mypy app
```

## Migrations

```bash
uv run alembic revision --autogenerate -m "describe change"
uv run alembic upgrade head
uv run alembic check            # fails if models and migrations drift
```

## Deploy (FastAPI Cloud)

```bash
uv run fastapi login
uv run fastapi deploy
```

Set the env vars in the dashboard (`RUN_MIGRATIONS_ON_STARTUP=true` applies migrations on boot) — see
[docs/self-hosting.md](../../docs/self-hosting.md).

## Layout

```
app/main.py       create_app(): middleware, error handlers, routers (redirect last)
app/config.py     Settings — the only place env vars are read
app/db.py         engine, sessions, UTC-safe datetime type
app/models.py     users, links, clicks, api_tokens, login_requests
app/schemas.py    request/response models
app/deps.py       credential → Principal, scopes, client IP, rate limits
app/routes/       links, guest, stats, tokens, auth, health, redirect
app/services/     shortcode, links, stats, clicks, geo, useragent, tokens
migrations/       Alembic
tests/            pytest (SQLite or Postgres)
```
