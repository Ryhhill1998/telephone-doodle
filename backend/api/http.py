"""HTTP routes: create and join a room.

Thin on purpose: every rule lives in `game_engine`, every room lives in
`rooms`. This module only translates between HTTP and
`RoomManager`.
"""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import JSONResponse

from api.rate_limit import RateLimits
from api.schemas import (
    CreateRoomRequest,
    CreateRoomResponse,
    JoinRoomRequest,
    JoinRoomResponse,
)
from rooms import NotAllowed, RoomGone, RoomManager, RoomNotFound, TooManyRooms, WrongPhase

router = APIRouter()


def _rooms(request: Request) -> RoomManager:
    return request.app.state.rooms


def _rate_limits(request: Request) -> RateLimits:
    return request.app.state.rate_limits


def _client_ip(request: Request) -> str:
    """The real client address.

    Relies on uvicorn being run with `--proxy-headers
    --forwarded-allow-ips='*'` in production, which rewrites
    `request.client.host` from Cloud Run's `X-Forwarded-For` -- safe there
    because Cloud Run terminates TLS and is the only thing that can ever
    reach the container, so every connection's immediate peer is already
    trusted.
    """
    assert request.client is not None
    return request.client.host


def _too_many_requests(window_seconds: float) -> JSONResponse:
    return JSONResponse(
        status_code=429,
        content={"detail": "too many requests"},
        headers={"Retry-After": str(int(window_seconds))},
    )


@router.post("/api/rooms", response_model=CreateRoomResponse)
async def create_room(
    body: CreateRoomRequest, request: Request
) -> CreateRoomResponse | JSONResponse:
    limits = _rate_limits(request)
    ip = _client_ip(request)
    if not limits.create_room.allow(ip):
        return _too_many_requests(limits.create_room.window_seconds)

    try:
        room, player, token = await _rooms(request).create_room(body.name)
    except NotAllowed as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except TooManyRooms as exc:
        raise HTTPException(status_code=503, detail="the server is full, try again soon") from exc
    return CreateRoomResponse(code=room.game.code, token=token, player_id=player.idx)


@router.post("/api/rooms/{code}/join", response_model=JoinRoomResponse)
async def join_room(
    code: str, body: JoinRoomRequest, request: Request
) -> JoinRoomResponse | JSONResponse:
    limits = _rate_limits(request)
    ip = _client_ip(request)
    if not limits.join.allow(ip):
        return _too_many_requests(limits.join.window_seconds)
    if limits.failed_join.is_exceeded(ip):
        return _too_many_requests(limits.failed_join.window_seconds)

    try:
        _, player, token = await _rooms(request).join_room(code.upper(), body.name)
    except (RoomNotFound, RoomGone) as exc:
        limits.failed_join.record(ip)
        raise HTTPException(status_code=404, detail="no such room") from exc
    except WrongPhase as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except NotAllowed as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return JoinRoomResponse(token=token, player_id=player.idx)
