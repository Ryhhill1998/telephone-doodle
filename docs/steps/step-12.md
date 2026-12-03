> Suggested reading (in docs/plan/): 01-product-spec.md; 03-architecture.md

### Step 12. End-to-end tests

Branch `feat/e2e`.

Playwright tests in `frontend/e2e/` that drive the real UI against the real backend and a real Postgres, with **three browser contexts as three players** (the only way to test what no unit test can: the canvas, the sockets and the multi-player sync together).

- `make e2e` starts Postgres (`make db`), the backend and the frontend (production build served locally), then runs Playwright. Use the latest stable Playwright and Chromium; add a WebKit project too if it is cheap, because iOS Safari is the riskiest browser for drawing.
- **Scenarios:** (1) full 3-player game: create room, join with code, shuffle seat order and check all three lobbies show the same order, start, pick a word (and check the three players' dealt options are all different), draw with pointer events (brush and fill), submit, guess, run through every round, reveal where the host's Next moves all three screens together and a non-host has no buttons, finish; (2) refresh a non-host mid-round (seat, word and draft drawing come back) and mid-reveal (lands on the current page); (3) host removes a player in the lobby (that player sees the removal message and the others' lists update); (4) restart the backend process mid-game and check the clients reconnect and the game continues; (5) a 429 from the rate limiter shows the friendly message.
- Keep the suite fast (aim for under about 3 minutes) and stable: no fixed sleeps, use Playwright's auto-waiting, retries only in CI and capture traces on failure.
- Add the `e2e` job to `ci.yml` (runs when backend or frontend changed; uploads the Playwright report on failure) and the `make e2e` target.

**Review checklist:** `make e2e` passes locally on a clean checkout and in CI; each scenario above exists; no flaky retries needed locally.

**Deviation:** `clickRevealForward` (`frontend/e2e/helpers.ts`) confirms every reveal click against an effect that changes on every step (the "Page X of Y" counter, or the Finished heading for the terminal click) and retries the whole click-and-confirm cycle on a 15s bound if the effect doesn't land. An earlier version used `force: true` to dodge Playwright's visual-stability wait, which occasionally let a click fire on a node already being replaced by the next broadcast-driven re-render and silently do nothing; the label text alone can't detect this, since "Next page" repeats across every page of a multi-page book. That surfaced in CI as `full-game.spec.ts` hanging for the full test timeout, on a different locator each time depending on which click was lost.

The same class of bug then surfaced in `reconnect.spec.ts`: `submitDrawRound`'s closing "Done" click sends the page over the websocket (`Draw.tsx`'s `handleDone`), and `useGameSocket`'s `send` silently drops the message if the socket isn't `OPEN` at that exact moment, with nothing in the UI to show it happened. Right after `second.page.reload()` the socket is briefly back in its initial `connecting` state before `ConnectionBanner` has anything to show, so a "Done" click that lands in that window was lost, and the test hung waiting for a round transition that would never arrive. `submitDrawRound` now calls a new `submitCurrentDraw` helper that confirms the click against the editable canvas leaving the page (this round's defining element) and retries the whole click-and-confirm cycle on the same 15s bound as `clickRevealForward`; `reconnect.spec.ts` uses `submitCurrentDraw` directly for the post-reload submit, where the already-drawn draft doesn't need `drawStroke` run again.

---
