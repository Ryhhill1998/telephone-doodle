# Manual playtest checklist

Run through these by hand before trusting a change that touches gameplay,
reconnects, or deploys. Not automated — some of these can't be (locking a
real phone, a real deploy mid-game).

- [ ] Refresh a non-host player mid-round and mid-reveal — they rejoin the
      same place, nothing is lost.
- [ ] Host skips a player who's gone quiet — the round still finishes.
- [ ] Play a full game with an odd player count and an even one.
- [ ] Type a long guess/word (near the character limit) and confirm it
      renders without breaking layout.
- [ ] Draw a big, detailed picture (lots of strokes) and confirm it submits
      and replays correctly for the next player.
- [ ] Play a round on a throttled/slow network connection.
- [ ] Lock a phone mid-round (scale-to-zero while idle), then unlock and
      confirm it reconnects into the right place.
- [ ] Deploy (API or frontend) while a game is in progress — it should not
      end the game.
- [ ] Reveal phase on several devices at once — every screen moves in step
      with the host.
