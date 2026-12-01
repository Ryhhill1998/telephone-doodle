import { expect, test } from '@playwright/test'

import { BACKEND_ORIGIN } from './backend'

const MAX_ATTEMPTS = 10

/**
 * Scenario (5) from `docs/steps/step-12.md`: a 429 from the create-room rate
 * limiter (`backend/settings.py`'s default of 5/minute per IP) shows the
 * friendly message instead of a raw error.
 *
 * This is the one scenario that deliberately exhausts a shared, per-IP limit
 * on the one backend every other test also shares, so before finishing it
 * waits for the window to clear -- via `expect.poll`, not a fixed sleep --
 * so whichever scenario happens to run next (same file list, either browser
 * project) never sees a stray 429 of its own.
 */
test('a 429 from the create-room limiter shows the friendly message', async ({ page }) => {
  const createRoom = () => page.request.post(`${BACKEND_ORIGIN}/api/rooms`, { data: { name: 'Rate' } })

  let limited = false
  for (let attempt = 0; attempt < MAX_ATTEMPTS && !limited; attempt++) {
    const response = await createRoom()
    limited = response.status() === 429
  }
  expect(limited).toBe(true)

  await page.goto('/')
  await page.getByLabel('Your name').fill('Rate')
  await page.getByRole('button', { name: 'Create a room' }).click()

  await expect(page.getByRole('alert')).toHaveText('Too many tries. Wait a minute, then try again.')
  await expect(page).toHaveURL(/\/$/)

  await expect
    .poll(async () => (await createRoom()).status(), { timeout: 65_000, intervals: [2_000] })
    .not.toBe(429)
})
