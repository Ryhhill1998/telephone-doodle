"""`SlidingWindowLimiter` and `ConnectionCounter` in isolation, with a fake
clock so the window can be rolled without a real sleep."""

from __future__ import annotations

from api.rate_limit import ConnectionCounter, SlidingWindowLimiter


class FakeClock:
    def __init__(self) -> None:
        self.now = 0.0

    def __call__(self) -> float:
        return self.now


def test_allows_up_to_the_limit_then_denies() -> None:
    limiter = SlidingWindowLimiter(2, 60, clock=FakeClock())

    assert limiter.allow("a") is True
    assert limiter.allow("a") is True
    assert limiter.allow("a") is False


def test_keys_are_independent() -> None:
    limiter = SlidingWindowLimiter(1, 60, clock=FakeClock())

    assert limiter.allow("a") is True
    assert limiter.allow("b") is True


def test_recovers_once_the_window_rolls() -> None:
    clock = FakeClock()
    limiter = SlidingWindowLimiter(1, 60, clock=clock)

    assert limiter.allow("a") is True
    assert limiter.allow("a") is False

    clock.now = 61
    assert limiter.allow("a") is True


def test_is_exceeded_does_not_consume() -> None:
    limiter = SlidingWindowLimiter(1, 60, clock=FakeClock())

    assert limiter.is_exceeded("a") is False
    assert limiter.is_exceeded("a") is False
    assert limiter.allow("a") is True


def test_record_counts_without_checking() -> None:
    limiter = SlidingWindowLimiter(1, 60, clock=FakeClock())

    limiter.record("a")
    assert limiter.is_exceeded("a") is True


def test_evict_idle_drops_fully_expired_keys() -> None:
    clock = FakeClock()
    limiter = SlidingWindowLimiter(1, 60, clock=clock)
    limiter.record("a")

    clock.now = 61
    limiter.evict_idle()

    assert "a" not in limiter._events


def test_connection_counter_tracks_concurrent_opens() -> None:
    counter = ConnectionCounter()

    counter.increment("1.2.3.4")
    counter.increment("1.2.3.4")
    assert counter.count("1.2.3.4") == 2

    counter.decrement("1.2.3.4")
    assert counter.count("1.2.3.4") == 1

    counter.decrement("1.2.3.4")
    assert counter.count("1.2.3.4") == 0
