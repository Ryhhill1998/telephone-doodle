# Telephone Doodle

A web app for playing "telephone pictionary" with family.

Each player starts a **book** by picking a word and drawing it. The books are then
passed around the circle, and players alternate between writing a guess for the
drawing they're handed and drawing the guess they're handed. At the end, every book
is revealed page by page — usually to considerable confusion.

3 to 10 players, all online at the same time, on phones, tablets or laptops.

**Play now:** https://telephone-doodle-9e7a70a4.web.app

## Stack

| Part | Choice |
|---|---|
| Backend | Python + FastAPI + WebSockets, `uv`, `ruff`, `pytest` |
| Database | Neon Postgres (free plan), `psycopg` 3, plain SQL |
| Frontend | Vite + React + TypeScript (strict), plain CSS |
| API hosting | Google Cloud Run, `europe-west2` (London) |
| UI hosting | Firebase Hosting |
| Infrastructure | Terraform (GCS remote state) |
| CI/CD | GitHub Actions, Workload Identity Federation (no stored keys) |
| Tests | `pytest`, `vitest` + Testing Library, Playwright end-to-end |

## Repo layout

```
backend/         FastAPI app: api/, rooms/, storage/, game_engine/
frontend/        Vite + React UI, design/ references, e2e/ Playwright suite
infrastructure/  Terraform for GCP
.github/         CI and deploy workflows
Makefile         every lint, test and build command lives here
```

## Architecture

- **Two origins.** The UI (Firebase Hosting, `*.web.app`) and the API/WebSockets
  (Cloud Run, `*.run.app`) are separate origins; the API allows the UI through
  CORS and checks the WebSocket `Origin` header itself (CORS doesn't cover WS).
- **One API instance.** Rooms live in that instance's memory; Postgres is the
  source of truth, so a room is loaded on demand from the database whenever a
  player connects and isn't already in memory. This is what lets the service
  scale to zero between games and survive a deploy or restart mid-game — every
  change is written to Postgres under a version guard, so two instances can
  never silently overwrite each other's snapshot.
- **Reveal sync.** In the reveal phase the server holds one shared pointer
  (`book`, `step`); only the host's taps move it, and every player's screen
  renders whatever the pointer currently says — so a refresh or reconnect
  always lands on the page everyone else is looking at.

## Development

Every command is a `make` target, and CI calls those same targets. `make help`
lists them.

```sh
make db        # local Postgres in Docker (the backend tests need it)
make dev       # Postgres, then the API and Vite dev server together
make install   # backend and frontend dependencies
make test      # backend and frontend suites
make lint
```

The backend tests run against a real Postgres rather than a fake, because what
they check — a partial unique index, a version-guarded write, a transaction that
has to be all or nothing — is decided by the database. `DATABASE_URL` points at
the container above by default; in production it comes from Secret Manager, and
there is no fallback if it is unset.

A game's state is written to Postgres after every change, so a deploy, a
restart or Cloud Run scaling to zero costs players a few seconds of
reconnecting, not the game in progress. A finished game's snapshot — and the
player tokens in it — is deleted as soon as the game ends.

## Deploy and rollback

Every push to `main` touching `backend/**` or `frontend/**` deploys itself via
GitHub Actions (Workload Identity Federation, no stored keys):

- **API**: builds, deploys with no traffic, health-checks the new revision,
  then switches traffic over and health-checks again — a failed post-switch
  check automatically moves traffic back. A manual rollback, if ever needed:
  `gcloud run services update-traffic doodle-api --region=europe-west2 --to-revisions=<previous-revision>=100 --project=telephone-doodle-9e7a70a4`.
- **Frontend**: Firebase Hosting keeps every previous release, so rollback is
  one click — Hosting dashboard → Release history → pick a release → Rollback.

Infrastructure itself is Terraform (`infrastructure/`), applied manually —
CD never touches it. See `infrastructure/README.md` for the full bootstrap
order and teardown.

## Cost and limits

A full 3-player game end-to-end cost **$0.00** against the $5/month budget
alert (GCP's free-tier credits absorbed the ~$0.21 of Cloud Run usage). Both
Cloud Run and Neon scale to zero between games, which means the first player
to open the app after a quiet spell eats a cold start of roughly **10-15
seconds** (Cloud Run spinning up plus Neon's compute waking up) before the
lobby appears. Rate limits and a connection cap protect the single Cloud Run
instance from abuse; see `backend/api/rate_limit.py`.

One Cloud Run metric is worth knowing about if you ever look: its "request
latency" graph will show multi-minute values for WebSocket connections —
that's the whole game's connection duration being counted as one request, not
an actual slow response.

## Known limitations

- Single Cloud Run instance (rooms live in its memory) — fine at family-game
  scale, would need shared state (Postgres LISTEN/NOTIFY or similar) to run
  more than one instance.
- No round timers, scoring, or player removal mid-game (the host's per-round
  Skip button covers a dropped player for that round only).
- Word picks are random from a fixed list — no custom/themed word packs yet.
- No way to look back at a finished game once everyone's left the room.

Beyond this, feature direction comes from actually playing it with people, not
a pre-written roadmap.

## Licence

Not yet decided.
