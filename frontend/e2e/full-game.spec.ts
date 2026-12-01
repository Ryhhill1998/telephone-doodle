import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'

import {
  advanceRevealToEnd,
  clickRevealForward,
  createRoomViaUI,
  joinRoomViaUI,
  pickFirstWordOption,
  readWordOptions,
  seatOrder,
  shuffleSeats,
  startGame,
  submitDrawRound,
  submitGuess,
  waitForLobby,
} from './helpers'
import { test } from './fixtures'

const NAMES = ['Alice', 'Blair', 'Casey']
const FORWARD_BUTTON = /^(Next page|Next book|Finish game)$/
const pageIndicator = (page: Page) => page.getByText(/^Page \d+ of \d+$/)

/**
 * Scenario (1) from `docs/steps/step-12.md`: a full 3-player game, start to
 * finish, through the real backend and three independent browser contexts.
 * No fixed sleeps -- every wait is on something the UI actually renders.
 */
test('a full 3-player game: lobby through reveal to finish', async ({ players }) => {
  // A real game through 3 browser contexts, under CI's variable load, has
  // repeatedly come within a hair of the 120s default and occasionally gone
  // over it (not a stuck step -- CI artifacts have shown it reach the very
  // last reveal click before being killed). `slow()` is Playwright's
  // documented way to grant one known-heavy test more budget without
  // raising the ceiling for every other test in the suite.
  test.slow()
  const [host, second, third] = players

  const code = await createRoomViaUI(host.page, NAMES[0])
  await waitForLobby(host.page)
  await joinRoomViaUI(second.page, code, NAMES[1])
  await joinRoomViaUI(third.page, code, NAMES[2])
  await Promise.all(players.map((player) => waitForLobby(player.page)))
  for (const player of players) {
    await expect(player.page.locator('.li')).toHaveCount(3)
  }

  // The host can shuffle seats; every lobby ends up showing the same order.
  // Three real browser contexts driving pointer input at once is heavy, so
  // every player action below runs one at a time -- the server's ready-based
  // rounds don't care about submission order, only that sync is correct.
  // A fair shuffle of 3 players can (1 time in 6) land back on the original
  // order, so waiting for "changed" would be wrong -- wait for every lobby to
  // agree with each other instead, however long that takes to broadcast.
  await shuffleSeats(host.page)
  await expect
    .poll(async () => {
      const [hostSeats, secondSeats, thirdSeats] = await Promise.all([
        seatOrder(host.page),
        seatOrder(second.page),
        seatOrder(third.page),
      ])
      return (
        JSON.stringify(hostSeats) === JSON.stringify(secondSeats) &&
        JSON.stringify(secondSeats) === JSON.stringify(thirdSeats)
      )
    })
    .toBe(true)

  await startGame(host.page)

  // Round 0: everyone is dealt 3 words; dealt options never repeat across players.
  const dealt: string[][] = []
  for (const player of players) {
    dealt.push(await readWordOptions(player.page))
  }
  const seen = new Set<string>()
  for (const options of dealt) {
    for (const word of options) {
      expect(seen.has(word)).toBe(false)
      seen.add(word)
    }
  }
  for (const [i, player] of players.entries()) {
    await pickFirstWordOption(player.page)
    // One player exercises both pointer-driven tools (brush and fill).
    await submitDrawRound(player.page, { fill: i === 0 })
  }

  // Round 1 (odd): guess the previous page.
  for (const player of players) {
    await expect(player.page.getByRole('heading', { name: 'What do you think this is?' })).toBeVisible()
    await submitGuess(player.page, 'A confused penguin')
  }

  // Round 2 (even, last for 3 players): draw the previous guess.
  for (const player of players) {
    await submitDrawRound(player.page)
  }

  // Reveal: only the host gets controls, and the host's taps move every screen.
  await expect(host.page.getByRole('button', { name: FORWARD_BUTTON })).toBeVisible()
  await expect(second.page.getByText(/is turning the pages/)).toBeVisible()
  await expect(second.page.getByRole('button', { name: FORWARD_BUTTON })).toHaveCount(0)
  await expect(second.page.getByRole('button', { name: 'Back' })).toHaveCount(0)

  const beforeStep = await pageIndicator(second.page).innerText()
  await clickRevealForward(host.page)
  // The host's own screen updates from the same broadcast as everyone
  // else's, so wait for it to change rather than reading it immediately.
  await expect.poll(() => pageIndicator(host.page).innerText()).not.toBe(beforeStep)
  const hostStep = await pageIndicator(host.page).innerText()
  await expect(pageIndicator(second.page)).toHaveText(hostStep)
  await expect(pageIndicator(third.page)).toHaveText(hostStep)

  await advanceRevealToEnd(host.page)

  // Finished: everyone sees "That's a wrap!" with one tile per book.
  for (const player of players) {
    await expect(player.page.getByRole('heading', { name: "That's a wrap!" })).toBeVisible()
    await expect(player.page.locator('.book')).toHaveCount(3)
  }
})
