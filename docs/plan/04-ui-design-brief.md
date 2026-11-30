## 4. UI design brief (the visual source of truth until `frontend/design/` exists)

The design is a single clickable file, `prototype.html`, with a `README.md` that explains how to update and publish it. I will give you both in Step 7 and they live in `frontend/design/`. A published copy for my review is at **https://claude.ai/artifact/HxHB2we3tHZBxYvmZcc3k1** (private to me; it may not open for you). **Do not start any frontend step until I have approved the design and given you those two files.** Implement the frontend to match it once approved. The tokens below are a summary; `prototype.html` has the exact values and every screen, error, banner and role variant (open it and use the rail at the bottom). Tokens:

- **Colours:** paper `#FAF6EE`, ink `#1E2330`, card `#FFFFFF`, line `#E4DCCB`, input border `#8C8676`, muted text `#5E6472`, primary action red `#C8381F` (white text), highlight yellow `#FFD95A`, soft yellow `#FFF1B8`, success green `#1F7A4D`, focus ring blue `#2B59C3`. Avatar fills: `#FFD95A #BFD7FF #FFC9BC #CDEBC8 #E3D4FF`. Brush palette (14 presets plus eraser and a custom-colour swatch): ink `#1E2330`, grey `#8C8676`, brown `#7A4B2A`, red `#C8381F`, pink `#F26B9B`, orange `#F08A24`, yellow `#FFD95A`, lime `#9BD13B`, green `#2E9B5B`, teal `#1FA8A0`, sky blue `#4FB3F0`, blue `#2B59C3`, purple `#7A4FC9`, skin `#F2C9A0`, eraser (white). The custom swatch (a rainbow ring) opens the browser's native colour picker (`<input type="color">`), as in the prototype. The prototype also defines dark-theme values for these; follow them.
- **Type:** Space Grotesk 500/700 for headings and the room code, Inter 400/500/600 for body.
- **Shape:** buttons radius 14, cards 20, inputs 12, pills 999. All tap targets at least 44px. Visible `:focus-visible` outline. Respect `prefers-reduced-motion`.
- **Layout:** phone-first at 390px wide; on wider screens centre a column (max about 480px). Every player, including during the reveal, follows along on their own device — there is no shared tablet/TV screen to design for.
- **Screens (8):**
  1. Home (name, create room, join with code; a "Rejoin room" prompt while a saved seat exists; rate-limit and room-not-found messages).
  2. Lobby (big room code with copy, numbered player list in seat order, host-only Shuffle order and remove-player crosses, host Start; players see "Waiting for the host"; a "You were removed" screen).
  3. Pick a word (3 options, shuffle, type your own; the button says "Draw it").
  4. Draw (round 1: "Your word, now draw it", with the word on a note; in later rounds the note shows the previous guess; 4:3 canvas, a two-row palette of 14 colours plus eraser and a custom-colour swatch (native picker), a **brush-size slider** (2 to 40 on the 800-wide canvas, with a live dot preview), a **fill (bucket) tool**, icon-only undo and clear, done).
  5. Waiting (player list with done, working, disconnected; host Skip; progress bar).
  6. Guess (the previous drawing and a text input).
  7. Reveal (author, verb, page, dots; first step of each book is the word card; the host has Back and Next page / Next book; every other player sees a "Jo is turning the pages" message instead of buttons).
  8. Finished ("That's a wrap!", a row of book tiles, Play again). No link.
- A **"Reconnecting..."** banner on every in-game screen, and a friendly **"Waking things up..."** banner if the first connection takes more than a couple of seconds (Cloud Run and Neon cold starts). Both are in the prototype (rail, Banner group).

---
