# syntax=docker/dockerfile:1
# ArchLink API — production image (uv + Python 3.14, non-root).

FROM ghcr.io/astral-sh/uv:python3.14-bookworm-slim AS build
WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never
COPY pyproject.toml uv.lock ./
RUN --mount=type=cache,target=/root/.cache/uv uv sync --locked --no-dev --no-install-project
COPY app ./app
COPY migrations ./migrations
COPY alembic.ini ./

FROM python:3.14-slim-bookworm
WORKDIR /app
RUN useradd --system --uid 10001 --home /app archlink
COPY --from=build --chown=archlink:archlink /app /app
ENV PATH="/app/.venv/bin:$PATH" \
    PYTHONUNBUFFERED=1 \
    RUN_MIGRATIONS_ON_STARTUP=true
USER archlink
EXPOSE 8000
HEALTHCHECK --interval=15s --timeout=3s --retries=5 \
  CMD python -c "import urllib.request,sys; sys.exit(urllib.request.urlopen('http://127.0.0.1:8000/health').status != 200)"
CMD ["fastapi", "run", "--entrypoint", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers"]
