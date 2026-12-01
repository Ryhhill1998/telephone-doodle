# API image only (see docs/plan/02-locked-decisions.md); the frontend is static
# files on Firebase Hosting, built and deployed separately.
#
# Same Python version as .python-version. `psycopg[binary,pool]` ships a
# compiled libpq, so no apt packages are needed to build or run this.
FROM python:3.15-slim AS builder

# uv's documented way to get the binary into a Docker build:
# https://docs.astral.sh/uv/guides/integration/docker/
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

WORKDIR /app

# Dependencies first so this layer only rebuilds when uv.lock/pyproject.toml
# change, not on every source edit.
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-install-project --no-dev

COPY . .
RUN uv sync --locked --no-dev

FROM python:3.15-slim

LABEL org.opencontainers.image.source="https://github.com/Ryhhill1998/telephone-doodle"

RUN useradd --no-create-home --uid 10001 app
WORKDIR /app
COPY --from=builder --chown=app:app /app /app

USER app
ENV PATH="/app/.venv/bin:${PATH}"

EXPOSE 8080

# `exec` replaces the shell so uvicorn is PID 1 and receives SIGTERM directly --
# required for main.py's lifespan shutdown (closes every socket with 1012) and
# --timeout-graceful-shutdown to actually run.
CMD ["sh", "-c", "exec uvicorn main:app --host 0.0.0.0 --port ${PORT:-8080} --proxy-headers --forwarded-allow-ips='*' --timeout-graceful-shutdown 8"]
