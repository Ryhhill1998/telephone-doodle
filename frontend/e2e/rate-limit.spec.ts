import { expect, test } from '@playwright/test'

import { BACKEND_ORIGIN } from './backend'

const MAX_ATTEMPTS = 10

/**
 * Scenario (5) from `docs/steps/step-12.md`: a 429 from the create-room rate
 * limiter (`backend/settings.py`'s default of 5/minute per IP) shows the
 * friendly message instead of a raw error.
 *
 * This is the one scenario that deliberately exhausts a shared, per-IP limit
 * on the one backend every other test also shares. It used to also wait for
 * the window to clear before finishing, via a confirming probe -- but that
 * probe is itself a create-room attempt, so recording its own success could
 * refill the window right back to the cap a moment after confirming it
 * clear, racing whichever scenario ran next into a 429 of its own. Rather
 * than guess at a wait that's actually clear, `createRoomViaUI` now retries
 * through a transient 429 itself, so no scenario here needs to leave the
 * limiter cold for its neighbours.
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
})
