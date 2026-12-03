# ArchLink API

FastAPI backend: link CRUD, public redirects, background click logging, stats, optional API tokens and
optional Google sign-in.

- Spec: [docs/api.md](../../docs/api.md) · Data model: [docs/data-model.md](../../docs/data-model.md)
- Config: [docs/configuration.md](../../docs/configuration.md#api-appsapi)

## Run

```bash
cp .env.example .env          # set ARCHLINK_API_KEY
uv sync
uv run alembic upgrade head
uv run fastapi dev app/main.py   # http://localhost:8000/docs
```

## Test

```bash
uv run pytest
uv run ruff check . && uv run mypy app
```

## Deploy (FastAPI Cloud)

```bash
uv run fastapi login
uv run fastapi deploy
```

Then set env vars in the dashboard and run migrations — see [docs/self-hosting.md](../../docs/self-hosting.md).

## Layout (planned)

```
app/  main.py config.py db.py models.py schemas.py deps.py routes/ services/
migrations/  tests/  pyproject.toml  .env.example
```
