# Progress

Update at the end of every step: tick it and add at most 5 lines under "What exists".

## Steps
- [x] 0 Preflight and repo creation
- [x] 1 Project scaffolding and CI
- [x] 2 Game engine (2a word bank, 2b engine)
- [x] 3 Storage layer
- [x] 4 Rooms and realtime API
- [x] 5 Durable games
- [x] 6 Rate limits and abuse protection
- [x] 7 Design review gate
- [x] 8 Frontend foundation and lobby
- [x] 9 Drawing canvas component
- [x] 10 Gameplay screens
- [x] 11 Reveal and finished screen
- [x] 12 End-to-end tests
- [x] 13 Packaging
- [x] 14 Terraform for GCP
- [x] 15 Bootstrap
- [x] 16 CD pipelines
- [ ] 17 Live verification and docs  <- NEXT

## What exists
- Repo `Ryhhill1998/telephone-doodle` (public). Personal-repo commits use the GitHub noreply identity, never the work email.
- Python 3.15 (uv), Node 26 LTS (`frontend/.nvmrc`), Postgres 19 (`make db`). Frontend lint is oxlint. Test client is `httpx2`. pytest runs with `-W error`. Backend tests need `make db` running.
- `game_engine/` is pure and complete: models and limits (`MIN_PLAYERS`, `MAX_PLAYERS`, `MAX_NAME_LENGTH`, `MAX_TEXT_LENGTH` in `models.py`), `WordBank`, rules, `view_for`, `to_dict`/`from_dict`. Host index and "has submitted" are derived. The host cannot be kicked. Only the host can move the reveal pointer.
- `storage/` (Step 3 PR): `Database` object wrapping the async pool; `create_game(code)`, `save_snapshot(id, status, snapshot, expected_version, host_idx, player_count)`, `load_game(code)`, `finish_game(id, players, books, pages)`, `RoomCodeTaken` (code generator must catch and retry). `main.py` has a lifespan that opens the pool and creates the schema; pool is on `app.state`.
- Import-linter config is in `backend/pyproject.toml`; a new package must be added to `root_packages`.
- `rooms/` (Step 4 PR): `RoomManager` with 4-letter room codes, join/token mapping, connection registry, per-player `state` broadcast after every change, 6h inactive-room cleanup; structured JSON event logging in `rooms/events.py`.
- `api/` (Step 4 PR): HTTP routes (`api/http.py`) and the WebSocket route (`api/ws.py`), Pydantic message schemas in `api/schemas.py`. Routes are thin and call into `rooms`.
- `settings.py`: `Settings` (pydantic-settings, `ALLOWED_ORIGINS`) with a cached `get_settings()` function injected via FastAPI's `Depends`; CORS and the WebSocket `Origin` check both read `allowed_origins`.
- `rooms/` (Step 5 PR): every lobby/round/reveal action now persists through version-guarded `save_snapshot`; `RoomManager.get_or_load` rebuilds a room from Postgres when it's not in memory (per-code lock, 24h freshness); a lost version race raises `RoomGone`, drops the room and closes its sockets with 1012; an hourly + at-startup sweep deletes abandoned games; `main.py`'s lifespan shutdown closes every socket with 1012 on SIGTERM.
- `api/rate_limit.py` (Step 6 PR): `SlidingWindowLimiter` (per-IP create/join/failed-join/ws-message rates) and `ConnectionCounter` (per-IP ws connections), bundled as `RateLimits` on `app.state`, built from new `Settings` fields; idle keys swept every 10 min.
- `rooms/manager.py` (Step 6 PR): `RoomManager` takes `max_rooms`/`max_connections`; `create_room` raises `TooManyRooms` (-> HTTP 503) past the cap; `at_connection_capacity()` backs the global WebSocket cap.
- `api/http.py`/`api/ws.py` (Step 6 PR): 429 + `Retry-After` for create/join/failed-join; WS closes with 4429 (connection caps) or 1008 (message flood); client IP comes from `request.client.host`/`websocket.client.host`, which only reflects the real address once uvicorn runs with `--proxy-headers --forwarded-allow-ips='*'` (deferred to Step 13's Dockerfile, noted in `step-06.md`).
- `frontend/design/` (Step 7 PR): `prototype.html` (self-contained, clickable) and `README.md` are the visual/interaction source of truth from here on; update `prototype.html` in the same PR as any design-affecting feature, per the README's WIP/Main artifact publishing workflow.
- `frontend/src/` (Step 8, 3 PRs): router (`/`, `/room/:code`), `config.ts`, design tokens in `index.css`; `game/useGameSocket` (auto-reconnect, terminal `gone`/`removed` statuses that clear the saved session), `game/types.ts`, `game/session.ts`, `game/api.ts`. Real Home (create/join/rejoin) and Lobby (seat order, shuffle, kick, Start) screens; `ConnectionBanner` and the "You were removed" screen. Only the `lobby` phase is wired up in `Room.tsx`; Word/Draw/Waiting/Guess/Reveal/Finished arrive in Steps 9-11.
- Frontend code style: arrow functions only (no `function` declarations/expressions), every export grouped into one statement at the end of the file (working agreement rule 14).
- Drawing canvas (Step 9, 2 PRs): pure helpers `lib/floodfill.ts` (scanline flood fill) and `lib/strokes.ts` (normalise/simplify/serialise/size, mirroring `MAX_OPERATIONS`/`MAX_POINTS` from `backend/api/schemas.py`); `components/canvasOps.ts` replays a `StrokeOp[]` onto a 2D context, shared by the editable `DrawingCanvas` and read-only `StrokeView` (which caches its rendered bitmap by the `strokes` reference). Not yet wired into `Room.tsx`/the game (Step 10).
- Dev-only `/sandbox` route (gated on `import.meta.env.DEV`, stripped from the production bundle) for trying the canvas outside a running game.
- Gameplay screens (Step 10, 2 PRs): `game/screen.ts`'s `screenFor` maps a `state` snapshot to the right screen (word-vs-draw in round 0 keys off `word` being `null`, not `options`, which stays populated after picking); `game/drafts.ts` saves/restores in-progress drawings and guesses to `localStorage` (24h TTL, cleared on submit). `components/Word.tsx`, `Draw.tsx`, `Guess.tsx`, `Waiting.tsx` and `RoundHeader.tsx` are wired into `Room.tsx`; `DrawingCanvas` gained an `initialStrokes` prop for draft restore.
- Manually verified end-to-end against the real backend: 3 tabs played a full game to the `reveal` phase; book-passing matches the product spec's `(seat - round) mod N` exactly (checked against the Postgres snapshot).
- Reveal and Finished screens (Step 11, 1 PR): `components/Reveal.tsx` renders `state.reveal`'s shared pointer (word card at step 0, then one step per page); only the host gets Back/Next/keyboard-arrow controls (server-enforced), everyone else gets a "is turning the pages" follow message. `components/Finished.tsx`'s "Play again" calls `createRoom` for a brand new room, same as Home's create flow.
- `index.css` gained `.page`/`.dots`/`.btnrow`/`.books`/`.book` from `frontend/design/prototype.html`, reusing the existing `.canvaswrap`/`.note`/`.follow`/`.av` primitives for reveal page content and avatars.
- `frontend/e2e/` (Step 12 PR): Playwright, three browser contexts as three players, against a real production build and real backend/Postgres (`make e2e` / `scripts/e2e.sh`). Scenarios: full 3-player game, non-host refresh mid-round/mid-reveal, host kicks a player, backend-restart reconnect, rate-limit 429. Chromium + WebKit on the full-game scenario; the two full-game-length scenarios are `test.slow()`.
- `backend/Dockerfile` (Step 13 PR): multi-stage, `python:3.15-slim` both stages, uv's documented Docker pattern (binary copied from `ghcr.io/astral-sh/uv`), runs as non-root, `CMD` uses `exec` so uvicorn is PID 1 and receives `SIGTERM` directly. ~246MB image; manually verified a 3-tab game and a clean `docker stop` (closes sockets 1012, exits well under 10s) against local Postgres.
- `frontend/firebase.json` (Step 13 PR): SPA rewrite, immutable cache on `/assets/**`, no-cache on `index.html`. `frontend/.env.production.example` documents `VITE_API_URL`; the real Firebase project/`.firebaserc` come in Step 15.
- GCP project `telephone-doodle-9e7a70a4` is live (Step 14/15 PR): everything in `infrastructure/` applied — Cloud Run placeholder service, Artifact Registry, WIF, Secret Manager, budget, Firebase Hosting site. Terraform state is remote (GCS bucket, versioned). Neon Postgres project exists (AWS `eu-west-2`, database `doodle`); its connection string is in Secret Manager as `database-url` version 1. GitHub repo variables set for Step 16's CD pipelines. See `infrastructure/README.md` for the full bootstrap order and its deviations from `step-15.md` as written.
- `.github/workflows/deploy-api.yml` and `deploy-frontend.yml` (Step 16, 2 PRs): health-gated Cloud Run traffic switch (build, `--no-traffic --tag=candidate`, poll the external check, shift traffic, re-check, rolling back on failure) and Firebase Hosting deploy; both authenticate via WIF. `backend/main.py` now has `/health` (public, used by the workflow) alongside `/healthz` (Cloud Run's internal startup probe only — the probe path isn't publicly routable). `infrastructure/README.md` documents both workflows plus the one-click Hosting rollback.
- `storage/database.py`: `Database.__init__` forces `channel_binding=disable` via `psycopg.conninfo.make_conninfo` — Neon's console-copied connection string ships `channel_binding=require`, which the libpq bundled in psycopg's binary wheel can't honour and rejects outright.
- `frontend/e2e/helpers.ts`: `clickRevealForward` and the new `submitCurrentDraw` confirm each UI action against an effect that actually, uniquely changes (a step counter, the canvas leaving) and retry on a 15s bound, replacing earlier `force: true`/swallowed-error patches that could silently no-op a click and hang a test for its full timeout. See `step-12.md`'s deviation notes for both instances.

## Open proposals (agreed in principle, not yet applied to the step files)
(none)
