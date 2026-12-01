import { expect } from '@playwright/test'

import {
  canvasDataUrl,
  clickRevealForward,
  createRoomViaUI,
  drawStroke,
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
 * Scenario (2) from `docs/steps/step-12.md`: a non-host reloading the page
 * mid-round gets their seat, picked word and in-progress drawing back; doing
 * the same mid-reveal lands them back on the page the group is already on.
 */
test('a non-host reconnects mid-round and mid-reveal', async ({ players }) => {
  const [host, second, third] = players

  const code = await createRoomViaUI(host.page, NAMES[0])
  await waitForLobby(host.page)
  await joinRoomViaUI(second.page, code, NAMES[1])
  await joinRoomViaUI(third.page, code, NAMES[2])
  await Promise.all(players.map((player) => waitForLobby(player.page)))
  await startGame(host.page)

  // Round 0: `second` picks a word and starts drawing, but doesn't submit --
  // reloading should bring their seat (same room, same screen), their word
  // and their in-progress drawing back exactly as left.
  await pickFirstWordOption(second.page)
  await drawStroke(second.page)
  const wordBefore = await second.page.locator('.note .w').innerText()
  const strokesBefore = await canvasDataUrl(second.page)

  await second.page.reload()

  await expect(second.page).toHaveURL(new RegExp(`/room/${code}$`))
  await expect(second.page.locator('.note .w')).toHaveText(wordBefore)
  await expect.poll(() => canvasDataUrl(second.page)).toBe(strokesBefore)

  // Finish the round normally for everyone so the game can keep going.
  await pickFirstWordOption(host.page)
  await submitDrawRound(host.page)
  await pickFirstWordOption(third.page)
  await submitDrawRound(third.page)
  await second.page.getByRole('button', { name: 'Done' }).click()

  // Round 1 (guess) and round 2 (draw, last for 3 players) go through as normal.
  for (const player of players) {
    await submitGuess(player.page, 'A confused penguin')
  }
  for (const player of players) {
    await submitDrawRound(player.page)
  }

  // Reveal: move a couple of pages in, then reload the non-host -- they
  // should land back on whatever page the group had already reached.
  await clickRevealForward(host.page)
  await clickRevealForward(host.page)
  const pageIndicator = (page: typeof second.page) => page.getByText(/^Page \d+ of \d+$/)
  const stepBefore = await pageIndicator(second.page).innerText()

  await second.page.reload()

  await expect(second.page).toHaveURL(new RegExp(`/room/${code}$`))
  await expect(pageIndicator(second.page)).toHaveText(stepBefore)
  await expect(second.page.getByText(/is turning the pages/)).toBeVisible()
})
