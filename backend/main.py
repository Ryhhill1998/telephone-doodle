"""Telephone Doodle API.

The FastAPI application: the health check, the database and `RoomManager` for
the lifetime of the process, and the `api` router (HTTP routes and the
WebSocket handler, Step 4).
"""

import asyncio
import contextlib
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api import router
from api.rate_limit import RateLimits
from rooms import RoomManager
from settings import get_settings
from storage import Database

#: How often idle rate-limit keys (client IPs, connection tokens with no
#: recent events) are swept out of memory.
RATE_LIMIT_CLEANUP_INTERVAL_SECONDS = 600


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Open the database and start the room manager on startup; reverse on shutdown.

    The schema is created here because this is the only moment the plan gives
    it: there is no migration step and no deploy hook, just an idempotent
    `CREATE TABLE IF NOT EXISTS` on every boot.

    Connecting before the app serves anything means a wrong `DATABASE_URL`
    fails the deploy rather than the first game. It's parked on `app.state`
    so `api`'s routes can reach it instead of a global.

    On SIGTERM, uvicorn runs this `finally` block as the ASGI shutdown event:
    every snapshot write already happened synchronously as part of the event
    that caused it, so closing every open socket with 1012 is all that is
    left to do before this instance goes away.
    """
    settings = get_settings()

    database = Database.from_env()
    await database.connect()
    await database.create_schema()
    app.state.db = database

    rooms = RoomManager(
        database, max_rooms=settings.max_rooms, max_connections=settings.max_ws_connections_total
    )
    await rooms.start()
    app.state.rooms = rooms

    rate_limits = RateLimits.from_settings(settings)
    app.state.rate_limits = rate_limits
    cleanup_task = asyncio.create_task(_rate_limit_cleanup_loop(rate_limits))

    try:
        yield
    finally:
        cleanup_task.cancel()
        with contextlib.suppress(asyncio.CancelledError):
            await cleanup_task
        await rooms.stop()
        await rooms.close_all_rooms()
        await database.close()


async def _rate_limit_cleanup_loop(rate_limits: RateLimits) -> None:
    while True:
        await asyncio.sleep(RATE_LIMIT_CLEANUP_INTERVAL_SECONDS)
        rate_limits.evict_idle()


app = FastAPI(title="Telephone Doodle API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(router)


@app.get("/healthz")
def healthz() -> dict[str, str]:
    """Liveness and startup probe.

    Deliberately does not touch the database. Neon's free-plan compute suspends
    after five minutes idle, and a probe that woke it would make a sleeping
    database able to fail a deploy.
    """
    return {"status": "ok"}


@app.get("/health")
def health() -> dict[str, str]:
    """External health check for `deploy-api.yml`'s traffic-switch gate.

    Cloud Run reserves whatever path is configured as the container's
    `startup_probe` and never routes public traffic to it, so a GitHub
    Actions `curl` against `/healthz` always 404s regardless of the app's
    actual health. This route exists purely so something outside the
    cluster can observe the same liveness signal.
    """
    return {"status": "ok"}
