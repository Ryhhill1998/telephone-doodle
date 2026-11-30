"""Abuse protection: one sliding-window limiter class for every per-client
cap in Step 6, plus a plain counter for the caps that count concurrency
rather than a rate.

Only `api` uses these -- they are an edge concern about raw client IPs and
open connections, which `rooms` has no notion of.
"""

from __future__ import annotations

import time
from collections import defaultdict, deque
from collections.abc import Callable
from dataclasses import dataclass, field

from settings import Settings

__all__ = ["ConnectionCounter", "RateLimits", "SlidingWindowLimiter"]


class SlidingWindowLimiter:
    """At most `limit` events per `key` in the trailing `window_seconds`.

    `allow` is the normal case: prune, check, and -- only if there is room --
    record the event in one call. `is_exceeded` peeks without recording, and
    `record` records without checking; together they let a caller decide
    *whether* an event counts before counting it (Step 6's "failed joins"
    rule: a join attempt is only counted against the stricter limit once it
    has actually failed).
    """

    def __init__(
        self,
        limit: int,
        window_seconds: float,
        *,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self._limit = limit
        self._window_seconds = window_seconds
        self._clock = clock
        self._events: dict[str, deque[float]] = defaultdict(deque)

    @property
    def window_seconds(self) -> float:
        """For a `Retry-After` header: how long a client should wait."""
        return self._window_seconds

    def allow(self, key: str) -> bool:
        window = self._prune(key)
        if len(window) >= self._limit:
            return False
        window.append(self._clock())
        return True

    def is_exceeded(self, key: str) -> bool:
        return len(self._prune(key)) >= self._limit

    def record(self, key: str) -> None:
        self._prune(key).append(self._clock())

    def evict_idle(self) -> None:
        """Drop every key whose window has fully expired.

        Without this, a limiter keyed by client IP would hold one deque per
        distinct IP ever seen for the life of the process, most of them
        empty. Called periodically (see `main.py`'s lifespan), not on every
        `allow`/`record`, since those already prune their own key's window.
        """
        for key in [key for key, window in self._events.items() if not self._prune(key)]:
            del self._events[key]

    def _prune(self, key: str) -> deque[float]:
        window = self._events[key]
        cutoff = self._clock() - self._window_seconds
        while window and window[0] <= cutoff:
            window.popleft()
        return window


class ConnectionCounter:
    """How many concurrent things (WebSocket connections) a key currently has
    open -- a count, not a rate, so nothing ever expires on its own."""

    def __init__(self) -> None:
        self._counts: dict[str, int] = defaultdict(int)

    def count(self, key: str) -> int:
        return self._counts[key]

    def increment(self, key: str) -> None:
        self._counts[key] += 1

    def decrement(self, key: str) -> None:
        self._counts[key] -= 1
        if self._counts[key] <= 0:
            del self._counts[key]


@dataclass
class RateLimits:
    """Every limiter `api` needs, built once at startup and kept on
    `app.state` for the life of the process."""

    create_room: SlidingWindowLimiter
    join: SlidingWindowLimiter
    failed_join: SlidingWindowLimiter
    ws_messages: SlidingWindowLimiter
    max_ws_connections_per_ip: int
    ws_connections_per_ip: ConnectionCounter = field(default_factory=ConnectionCounter)

    @classmethod
    def from_settings(cls, settings: Settings) -> RateLimits:
        return cls(
            create_room=SlidingWindowLimiter(settings.rate_limit_create_room_per_minute, 60),
            join=SlidingWindowLimiter(settings.rate_limit_join_per_minute, 60),
            failed_join=SlidingWindowLimiter(settings.rate_limit_failed_join_per_minute, 60),
            ws_messages=SlidingWindowLimiter(settings.max_ws_messages_per_second, 1),
            max_ws_connections_per_ip=settings.max_ws_connections_per_ip,
        )

    def evict_idle(self) -> None:
        self.create_room.evict_idle()
        self.join.evict_idle()
        self.failed_join.evict_idle()
        self.ws_messages.evict_idle()
