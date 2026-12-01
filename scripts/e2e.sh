#!/usr/bin/env bash
# Orchestrates `make e2e`: builds the frontend's production bundle, starts the
# backend and a static preview server for it as two real origins (matching
# docs/plan/03-architecture.md, not the dev proxy), waits for both, then runs
# Playwright. Called only via `make e2e`, which already started Postgres and
# exports DATABASE_URL.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FRONTEND_DIR="${ROOT_DIR}/frontend"
BACKEND_DIR="${ROOT_DIR}/backend"

BACKEND_PORT=8000
FRONTEND_PORT=4173
BACKEND_ORIGIN="http://127.0.0.1:${BACKEND_PORT}"
FRONTEND_ORIGIN="http://127.0.0.1:${FRONTEND_PORT}"

# Matched by command line, not by a remembered PID: the backend-restart
# scenario kills and respawns the backend itself mid-suite, so by the time
# this cleanup runs the original PID may already be gone.
cleanup() {
  pkill -f "uvicorn main:app.*--port ${BACKEND_PORT}" 2>/dev/null || true
  pkill -f "vite preview --port ${FRONTEND_PORT}" 2>/dev/null || true
}
trap cleanup EXIT

echo "Building the frontend (VITE_API_URL=${BACKEND_ORIGIN})..."
VITE_API_URL="${BACKEND_ORIGIN}" npm --prefix "${FRONTEND_DIR}" run build

echo "Installing Playwright's browsers..."
npm --prefix "${FRONTEND_DIR}" exec -- playwright install --with-deps chromium webkit

echo "Starting the backend on ${BACKEND_ORIGIN}..."
ALLOWED_ORIGINS="${FRONTEND_ORIGIN}" uv --directory "${BACKEND_DIR}" run uvicorn main:app \
  --host 127.0.0.1 --port "${BACKEND_PORT}" &

echo "Starting the frontend preview server on ${FRONTEND_ORIGIN}..."
# `--host 127.0.0.1` pins the bind address: unqualified `localhost` resolves
# to ::1 first on some runners, which a 127.0.0.1 health check can't reach.
npm --prefix "${FRONTEND_DIR}" run preview -- --host 127.0.0.1 --port "${FRONTEND_PORT}" --strictPort &

echo "Waiting for both to answer..."
for _ in $(seq 1 60); do
  if curl -sf "${BACKEND_ORIGIN}/healthz" >/dev/null && curl -sf "${FRONTEND_ORIGIN}/" >/dev/null; then
    break
  fi
  sleep 1
done
curl -sf "${BACKEND_ORIGIN}/healthz" >/dev/null || { echo "backend never came up" >&2; exit 1; }
curl -sf "${FRONTEND_ORIGIN}/" >/dev/null || { echo "frontend preview never came up" >&2; exit 1; }

npm --prefix "${FRONTEND_DIR}" run test:e2e
