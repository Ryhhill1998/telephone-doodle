"""`POST /api/rooms` and `POST /api/rooms/{code}/join`."""

from __future__ import annotations

from fastapi.testclient import TestClient

from api.rate_limit import SlidingWindowLimiter
from main import app


def test_create_room_returns_a_code_token_and_player_id() -> None:
    with TestClient(app) as client:
        response = client.post("/api/rooms", json={"name": "Jo"})

    assert response.status_code == 200
    body = response.json()
    assert len(body["code"]) == 4
    assert body["player_id"] == 0
    assert body["token"]


def test_join_room_adds_a_second_player() -> None:
    with TestClient(app) as client:
        code = client.post("/api/rooms", json={"name": "Jo"}).json()["code"]

        response = client.post(f"/api/rooms/{code}/join", json={"name": "Sam"})

    assert response.status_code == 200
    assert response.json()["player_id"] == 1


def test_join_room_rejects_an_unknown_code() -> None:
    with TestClient(app) as client:
        response = client.post("/api/rooms/ZZZZ/join", json={"name": "Sam"})

    assert response.status_code == 404


def test_join_room_rejects_an_empty_name() -> None:
    with TestClient(app) as client:
        code = client.post("/api/rooms", json={"name": "Jo"}).json()["code"]

        response = client.post(f"/api/rooms/{code}/join", json={"name": "   "})

    assert response.status_code == 400


def test_create_room_rejects_an_empty_name() -> None:
    with TestClient(app) as client:
        response = client.post("/api/rooms", json={"name": ""})

    assert response.status_code == 400


def test_create_room_is_rate_limited_per_ip() -> None:
    with TestClient(app, client=("1.1.1.1", 0)) as client:
        client.app.state.rate_limits.create_room = SlidingWindowLimiter(2, 60)

        assert client.post("/api/rooms", json={"name": "A"}).status_code == 200
        assert client.post("/api/rooms", json={"name": "B"}).status_code == 200
        response = client.post("/api/rooms", json={"name": "C"})

        assert response.status_code == 429
        assert response.headers["retry-after"] == "60"

    with TestClient(app, client=("2.2.2.2", 0)) as other:
        other.app.state.rate_limits.create_room = SlidingWindowLimiter(2, 60)
        assert other.post("/api/rooms", json={"name": "D"}).status_code == 200


def test_join_is_rate_limited_per_ip() -> None:
    with TestClient(app, client=("1.1.1.1", 0)) as client:
        code = client.post("/api/rooms", json={"name": "Host"}).json()["code"]
        client.app.state.rate_limits.join = SlidingWindowLimiter(1, 60)

        assert client.post(f"/api/rooms/{code}/join", json={"name": "A"}).status_code == 200
        response = client.post(f"/api/rooms/{code}/join", json={"name": "B"})

        assert response.status_code == 429


def test_failed_joins_are_rate_limited_separately_from_successful_joins() -> None:
    with TestClient(app, client=("1.1.1.1", 0)) as client:
        code = client.post("/api/rooms", json={"name": "Host"}).json()["code"]
        client.app.state.rate_limits.failed_join = SlidingWindowLimiter(1, 60)

        # A successful join never counts against the failed-join limiter.
        assert client.post(f"/api/rooms/{code}/join", json={"name": "A"}).status_code == 200
        assert client.post(f"/api/rooms/{code}/join", json={"name": "B"}).status_code == 200

        assert client.post("/api/rooms/ZZZZ/join", json={"name": "C"}).status_code == 404
        response = client.post("/api/rooms/YYYY/join", json={"name": "D"})
        assert response.status_code == 429


def test_a_normal_ten_player_game_never_hits_a_rate_limit() -> None:
    with TestClient(app, client=("1.1.1.1", 0)) as client:
        code = client.post("/api/rooms", json={"name": "Host"}).json()["code"]
        for i in range(9):
            response = client.post(f"/api/rooms/{code}/join", json={"name": f"P{i}"})
            assert response.status_code == 200
