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

__all__ = ["ConnectionCounter", "SlidingWindowLimiter"]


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
