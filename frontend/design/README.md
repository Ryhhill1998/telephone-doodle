# Design prototype

`prototype.html` is the visual and interaction source of truth for Telephone Doodle. It is a single, self-contained, clickable page: open it in a browser, no build step and no server. Nothing in it is connected to a backend. The real frontend (`frontend/src`) is built to match it.

## Links

| Artifact | What it is | Link |
|---|---|---|
| **Main** | The approved design. Always matches `prototype.html` on `main`. | https://claude.ai/artifact/HxHB2we3tHZBxYvmZcc3k1 |
| **WIP** | The design of the PR currently under review. Overwritten by each UI PR. | https://claude.ai/artifact/FkgiNzu5vSHEC3aXReWxVy |

Both artifacts are private to the repo owner. Each keeps the same URL for its whole life, so these links only change if an artifact is deleted and recreated (then update this table in a `docs/` PR).

An older version of the design made with the Claude Design canvas (`https://claude.ai/artifact/M7Wh9dZHav7oH6aMPWqgHY`) is superseded by this file. Do not build from it.

## How the file is organised

The rainbow swatch in the colour palette opens the browser's native colour picker (`<input type="color">`). This is the approved design, not a placeholder — there is no bespoke in-app colour picker and no row of recent colours.

Everything is in `prototype.html`, top to bottom:

1. **Tokens** (`:root` at the top of `<style>`): colours, fonts, shadow. Light values on `:root`, dark values redefined under `prefers-color-scheme: dark` and `[data-theme="dark"]`. Every colour in the file comes from a token. The real app copies these as CSS custom properties.
2. **Components**: small CSS classes (`.btn`, `.pill`, `.card`, `.list`, `.note`, `.hero`, `.opt`, `.sw`, `.banner`, and so on). A new screen should reuse these before adding new ones.
3. **Data**: `PEOPLE`, `WORD_SETS`, `PALETTE`, sample drawings, and `SAMPLE_OPS` (a drawing in the real operation-list format).
4. **State**: one object, `S`, holding the current `view`, the `role` (host or player), the banner, and one small sub-object per screen. `fresh()` builds the starting state.
5. **Views**: one function per screen (`viewHome`, `viewLobby`, ...) returning an HTML string. They only read `S`.
6. **Canvas**: the drawing code (`strokeOp`, `floodFill`, `fillOp`, pointer handlers). It is the reference behaviour for the real `DrawingCanvas`: operations use the shipped API shape (`backend/api/schemas.py`): `{t:"brush", c, s, p}` strokes and `{t:"fill", c, p:[[x,y]]}` flood fills, with coordinates as 0..1 fractions of the 800 by 600 canvas. `floodFill` is a pure function over a pixel buffer.
7. **Prototype rail** (`rail()`): the dark bar fixed to the bottom. It jumps between screens and states. It is prototype furniture and is never built.
8. **Render and events**: `render()` redraws the page from `S`; one click listener handles every `data-act` (a real button in the design) and `data-proto` (a rail button); an `input` listener handles text fields marked `data-bind="screen.field"`.

## What each rail group shows

| Group | Buttons |
|---|---|
| Screen | The eight screens: Home, Lobby, Word, Draw, Waiting, Guess, Reveal, Finished |
| View as | Host or Player. Changes the Lobby (shuffle, remove, Start), Waiting (Skip) and Reveal (Back and Next buttons vs "follows along") |
| Home | Join open, Rejoin, Rate limited, Room not found, Server full, Something wrong |
| Lobby | 5, 3 or 2 players (Start is disabled under 3), an offline player, the "You were removed" screen, Start/Shuffle order/remove-a-player sending or failed |
| Word | Shuffle words or Draw it sending or failed |
| Draw | Round 1 (draw your own word), Round 3 (draw a previous guess), a pre-filled sample drawing, the previous page left blank (skipped), Done sending or Done couldn't send |
| Waiting | A disconnected player the host can skip, after skipping, everyone done, Skip sending or failed |
| Guess | The previous page left blank (skipped), Done sending or failed |
| Reveal | The word card, a drawing page, the last page of a book (Next book vs Finish game on the last book), a skipped page, Back/Next/Finish sending or failed |
| Banner | None, Reconnecting — a brief, lightweight reconnect while a screen already has content. Shown on every in-game screen, never blocks interaction with it |
| Loading page | None, Room, "Waking up", Stuck (a top-left "Back to Home" nav plus Try again) — a full-page, non-interactive state for anything with no content yet to show: loading or rejoining a room, or a reconnect that's gone on too long |
| Theme | Auto, Light, Dark |

The prototype is also clickable end to end: create a room, shuffle and remove players, start, pick or type a word, draw (brush, fill, eraser, custom colour, brush-size slider, undo, clear), and click through to the reveal and the finished screen. Your own drawing shows up as page 2 in the reveal.

## Updating the prototype for a new feature

Change `prototype.html` in the same PR as the feature. Design first, code second: the PR that changes the frontend should not be the first time anyone sees the screen.

1. **Add the state.** Add fields to the screen's part of `fresh()`. Keep state flat and readable.
2. **Draw it.** Add or change a `view...` function. Reuse existing components and tokens; if you need a new colour, add a token in all three places (light, `prefers-color-scheme: dark`, `[data-theme="dark"]`), never a literal colour in a component. Minimum 44px tap targets, a visible focus state, real `<label>`s for inputs, `aria-pressed` on toggles, `role="alert"` on error messages.
3. **Wire the behaviour.** Add an `act` branch in the click listener for a new button (`data-act="..."`), or a `data-bind` on a text input. Keep behaviour minimal: enough to show how the screen works, not a second implementation of the app.
4. **Add rail buttons for every new state.** Each new screen, error, empty state, role difference or banner needs a rail button so a reviewer can reach it in one click. Add the screen to `views` in `render()`, the Screen group, and a `rail()` group (or an extra button in an existing one) for its variants. Mark the active button with the same condition that picks the view.
5. **Mark prototype-only controls.** Anything that exists only to move around the prototype (rail buttons, "Prototype only: ..." dashed buttons) is dashed or in the rail and is not built.
6. **Update this README** if you added a screen, a rail group or a token, and keep the table above accurate.
7. **Check it**, in a desktop window and at phone width (about 390px), in light and dark, with the rail states for your change. Nothing should overflow the phone frame and the browser console should be clean.
8. **Then build it.** In the frontend PR, follow the prototype: same copy, spacing, tokens and states. If the build has to differ (a technical limit, a better idea), update the prototype in the same PR so the two never drift.

Keep the file dependency-free: no build tools and no libraries, because it has to open from a double-click and publish as one artifact. Fonts come from Google Fonts, with fallback stacks.

## Publishing: WIP for open PRs, Main after merge

Claude Code publishes with the Artifact tool. Both artifacts already exist; publishing to an artifact's URL updates it in place and keeps the link.

### On a PR that changes the design (WIP)

1. Make the change in `frontend/design/prototype.html` and test it as above.
2. Make a temporary copy with a WIP title and the branch name in the rail. Do not commit this copy:

   ```bash
   sed -e 's#<title>Telephone Doodle</title>#<title>Telephone Doodle WIP</title>#' \
       -e 's#^const REF = "v0";#const REF = "<branch-name>";#' \
       frontend/design/prototype.html > /tmp/prototype-wip.html
   ```

3. Publish that copy to the **WIP** artifact: Artifact tool, `file_path` `/tmp/prototype-wip.html`, `url` `https://claude.ai/artifact/FkgiNzu5vSHEC3aXReWxVy`.
4. Put the WIP link in the PR description under "Design" and say which rail buttons show the change. Do not change the Main artifact.
5. Each push that changes the design is published to WIP again. If two design PRs are open at once, create a second WIP artifact (title `Telephone Doodle WIP <PR number>`) rather than overwriting the first.

### After the PR is merged (Main)

1. Check out the updated `main`.
2. Publish the committed file as it is (no `sed`) to the **Main** artifact: Artifact tool, `file_path` `frontend/design/prototype.html`, `url` `https://claude.ai/artifact/HxHB2we3tHZBxYvmZcc3k1`.
3. Open Main and confirm the rail shows `v0` and the change is there.
4. Leave WIP alone; the next design PR overwrites it. (To reset it, publish a copy with `REF` set to `WIP: no open PR`.)

The Main link in the table at the top stays the same. It changes only if the Main artifact is recreated, in which case update this README in a small `docs/` PR.

A PR that does not change `prototype.html` publishes nothing.

### Prompt to give Claude Code

> I merged PR #<n>. Publish `frontend/design/prototype.html` from `main` to the Main design artifact listed in `frontend/design/README.md`, then confirm it matches.

> Publish the WIP design for this branch following `frontend/design/README.md`, and add the link to the PR description.

## Not designed yet

Add these here when they are designed, then remove them from this list:

- A bespoke in-app colour picker (only if the native one proves a problem; it would be a design change)
- Any new feature requested from playtesting feedback (scoring, voting, highlights, a history page, etc.) — design it here before it's built
