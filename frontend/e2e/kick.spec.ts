import { expect } from '@playwright/test'

import { createRoomViaUI, joinRoomViaUI, seatOrder, waitForLobby } from './helpers'
import { test } from './fixtures'

const NAMES = ['Alice', 'Blair', 'Casey']

/**
 * Scenario (3) from `docs/steps/step-12.md`: the host removes a player in
 * the lobby. That player sees the removal message; everyone else's player
 * list updates.
 */
test('the host removes a player from the lobby', async ({ players }) => {
  const [host, second, third] = players

  const code = await createRoomViaUI(host.page, NAMES[0])
  await waitForLobby(host.page)
  await joinRoomViaUI(second.page, code, NAMES[1])
  await joinRoomViaUI(third.page, code, NAMES[2])
  await Promise.all(players.map((player) => waitForLobby(player.page)))
  for (const player of players) {
    await expect(player.page.locator('.li')).toHaveCount(3)
  }

  await host.page.getByRole('button', { name: `Remove ${NAMES[1]}` }).click()

  await expect(second.page.getByRole('heading', { name: 'You were removed from the room' })).toBeVisible()
  await expect(second.page.getByText(`room ${code}`)).toBeVisible()
  await expect(second.page.getByRole('button', { name: 'Back to home' })).toBeVisible()

  for (const page of [host.page, third.page]) {
    await expect(page.locator('.li')).toHaveCount(2)
    expect(await seatOrder(page)).not.toContain(NAMES[1])
  }
})
