import { expect } from '@playwright/test'

import { restartBackend } from './backend'
import {
  createRoomViaUI,
  joinRoomViaUI,
  pickFirstWordOption,
  startGame,
  submitDrawRound,
  submitGuess,
  waitForLobby,
} from './helpers'
import { test } from './fixtures'

const NAMES = ['Alice', 'Blair', 'Casey']

/**
 * Scenario (4) from `docs/steps/step-12.md`: restarting the backend process
 * mid-game drops every socket, but the clients reconnect on their own and the
 * game picks up where it left off (the room is rebuilt from Postgres, not
 * just held in memory -- see `rooms/manager.py`'s `get_or_load`).
 */
test('clients reconnect and the game continues after a backend restart', async ({ players }) => {
  const [host, second, third] = players

  const code = await createRoomViaUI(host.page, NAMES[0])
  await waitForLobby(host.page)
  await joinRoomViaUI(second.page, code, NAMES[1])
  await joinRoomViaUI(third.page, code, NAMES[2])
  await Promise.all(players.map((player) => waitForLobby(player.page)))
  await startGame(host.page)

  // Round 0, fully submitted, so every player's next screen (the round 1
  // guess) is something we can assert on after the restart.
  for (const player of players) {
    await pickFirstWordOption(player.page)
    await submitDrawRound(player.page)
  }
  for (const player of players) {
    await expect(player.page.getByRole('heading', { name: 'What do you think this is?' })).toBeVisible()
  }

  await restartBackend()

  // Reconnection is automatic (`useGameSocket`'s backoff) and not
  // instantaneous, so wait for the banner to clear rather than assume a
  // fixed delay -- `expect` already polls.
  for (const player of players) {
    await expect(player.page.locator('[role="status"]')).toHaveCount(0, { timeout: 30_000 })
  }

  // The game continues: everyone can still submit into the same round. Right
  // after a restart the connection can flicker once more as the backend
  // finishes settling, even after the banner above has already cleared --
  // `send()` silently drops a message if the socket isn't open at that exact
  // moment, with nothing in the UI to show it happened. `toPass` retries the
  // whole submit until this player's own screen confirms it actually landed.
  for (const player of players) {
    const stillGuessing = player.page.getByRole('heading', { name: 'What do you think this is?' })
    await expect(async () => {
      // Only (re-)submit while still on the guess screen -- once it's gone,
      // a stale retry re-clicking "Done" would resubmit a second time.
      if ((await stillGuessing.count()) > 0) await submitGuess(player.page, 'A confused penguin')
      await expect(stillGuessing).toHaveCount(0)
    }).toPass({ timeout: 30_000 })
  }
  for (const player of players) {
    await expect(player.page.locator('canvas[aria-label="Drawing canvas"]')).toBeVisible()
  }
})
