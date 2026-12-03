import { expect } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

/** Everything here drives the real UI the way a player would -- accessible
 * labels and button text, the same names used by `frontend/src`'s components
 * -- except where the content is inherently unpredictable (the dealt word
 * options), where a structural selector is the only option. */

const ROOM_CODE_PATTERN = /\/room\/([A-Z]{4})$/

/** A neighbouring test can leave the shared, per-IP create-room limiter
 * still warm, so a click here can land on the same 429 `rate-limit.spec.ts`
 * tests directly -- the product's own message for that is "wait a minute,
 * then try again", so this retries the whole click-and-confirm cycle out to
 * the limiter's 60s window rather than assuming the first click always has
 * quota. */
const createRoomViaUI = async (page: Page, name: string): Promise<string> => {
  await page.goto('/')
  await page.getByLabel('Your name').fill(name)

  await expect(async () => {
    await page.getByRole('button', { name: 'Create a room' }).click()
    await page.waitForURL(ROOM_CODE_PATTERN, { timeout: 5_000 })
  }).toPass({ timeout: 65_000 })

  const match = page.url().match(ROOM_CODE_PATTERN)
  if (match === null) throw new Error(`unexpected room URL: ${page.url()}`)
  return match[1]
}

const joinRoomViaUI = async (page: Page, code: string, name: string): Promise<void> => {
  await page.goto('/')
  await page.getByLabel('Your name').fill(name)
  await page.getByRole('button', { name: 'Have a code? Join a room' }).click()
  await page.getByLabel('Room code').fill(code)
  await page.getByRole('button', { name: 'Join' }).click()
  await page.waitForURL(`/room/${code}`)
}

const waitForLobby = async (page: Page): Promise<void> => {
  await page.getByText('Lobby', { exact: true }).waitFor()
}

const seatOrder = (page: Page): Promise<string[]> => page.locator('.li .name').allTextContents()

const shuffleSeats = async (hostPage: Page): Promise<void> => {
  await hostPage.getByRole('button', { name: 'Shuffle order' }).click()
}

const startGame = async (hostPage: Page): Promise<void> => {
  await hostPage.getByRole('button', { name: 'Start game' }).click()
}

/** The 3 dealt word options (round 0's `Word` screen). Read before anyone
 * picks, so callers can check they never repeat across players. */
const readWordOptions = async (page: Page): Promise<string[]> => {
  const options = page.locator('.opt')
  await options.first().waitFor()
  const texts = await options.allTextContents()
  return texts.map((text) => text.trim())
}

const pickFirstWordOption = async (page: Page): Promise<void> => {
  await page.locator('.opt').first().click()
  await page.getByRole('button', { name: 'Draw it' }).click()
}

/** `DrawingCanvas` sizes its backing store from a `ResizeObserver` on mount,
 * so it can report "visible" with a stale zero-size box for a moment after
 * the element appears. Poll until layout has actually settled. */
const waitForLaidOutBox = async (
  locator: Locator,
): Promise<{ x: number; y: number; width: number; height: number }> => {
  await locator.waitFor()
  await expect
    .poll(async () => {
      const box = await locator.boundingBox()
      return box !== null && box.width > 0 && box.height > 0
    })
    .toBe(true)

  const box = await locator.boundingBox()
  if (box === null) throw new Error('element has no bounding box after layout settled')
  return box
}

/** A brush stroke across the canvas -- the product's pointer-driven drawing
 * tool -- left as a draft (not submitted), so draft-restore tests can draw
 * without finishing the round. */
const drawStroke = async (page: Page): Promise<void> => {
  const canvas = page.locator('canvas[aria-label="Drawing canvas"]')
  const box = await waitForLaidOutBox(canvas)

  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.8, { steps: 8 })
  await page.mouse.up()
}

/** The canvas's rendered pixels as a data URL -- `canvasOps` replays strokes
 * deterministically, so the same strokes always produce the same bitmap,
 * which is how a draft-restore test confirms the drawing actually came
 * back rather than just that *some* canvas is present. */
const canvasDataUrl = async (page: Page): Promise<string> => {
  const canvas = page.locator('canvas[aria-label="Drawing canvas"]')
  await waitForLaidOutBox(canvas)
  return canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL())
}

/** Clicks the Draw screen's `Done`, confirming the submit actually reached
 * the server before moving on. `handleDone` sends over the socket and
 * changes nothing else in the DOM, and `send()` silently drops the message
 * if the socket isn't open yet (e.g. moments after a `page.reload()`) --
 * confirm against the canvas leaving instead of trusting the click, same
 * pattern as `clickRevealForward`. */
const submitCurrentDraw = async (page: Page): Promise<void> => {
  const canvas = page.locator('canvas[aria-label="Drawing canvas"]')
  await expect(async () => {
    await page.getByRole('button', { name: 'Done' }).click({ timeout: 3_000 })
    await expect(canvas).toHaveCount(0, { timeout: 2_000 })
  }).toPass({ timeout: 15_000 })
}

/** Draws a brush stroke and, optionally, a fill -- the product's two
 * pointer-driven drawing tools -- then submits the page. */
const submitDrawRound = async (page: Page, { fill = false }: { fill?: boolean } = {}): Promise<void> => {
  const canvas = page.locator('canvas[aria-label="Drawing canvas"]')
  await drawStroke(page)

  if (fill) {
    const box = await waitForLaidOutBox(canvas)
    await page.getByRole('button', { name: 'Fill tool' }).click()
    await canvas.click({ position: { x: box.width * 0.5, y: box.height * 0.5 } })
  }

  await submitCurrentDraw(page)
}

/** Same race as `submitCurrentDraw`: the guess's "Done" click sends over the
 * same `send()` that silently drops a message if the socket isn't `OPEN` at
 * that exact moment, so it confirms against the guess input leaving the
 * page rather than trusting the click. */
const submitGuess = async (page: Page, text: string): Promise<void> => {
  const input = page.getByLabel('Your guess')

  await expect(async () => {
    await input.fill(text, { timeout: 3_000 })
    await page.getByRole('button', { name: 'Done' }).click({ timeout: 3_000 })
    await expect(input).toHaveCount(0, { timeout: 2_000 })
  }).toPass({ timeout: 15_000 })
}

/** Clicks the host's single forward control, whatever it's currently
 * labelled ("Next page" mid-book, "Next book"/"Finish game" at its end).
 *
 * Every click triggers a broadcast-driven re-render, which occasionally
 * races the click itself: the button is swapped out between Playwright
 * resolving it and the click landing, so the click is silently lost (the
 * label alone can't detect this -- "Next page" repeats across every page of
 * a multi-page book). Confirming via the step counter and retrying the
 * whole click-and-confirm cycle on a short bound, rather than trusting a
 * single unbounded click, is what survives that race -- and fails within
 * seconds instead of hanging for the rest of the test's budget if the UI is
 * genuinely stuck. */
const clickRevealForward = async (hostPage: Page): Promise<string> => {
  const button = hostPage.getByRole('button', { name: /^(Next page|Next book|Finish game)$/ })
  const label = await button.innerText()
  const finished = hostPage.getByRole('heading', { name: "That's a wrap!" })

  if (label === 'Finish game') {
    await expect(async () => {
      await button.click({ timeout: 3_000 })
      await expect(finished).toBeVisible({ timeout: 2_000 })
    }).toPass({ timeout: 15_000 })
    return label
  }

  const step = hostPage.getByText(/^Page \d+ of \d+$/)
  const previousStep = await step.innerText()

  await expect(async () => {
    await button.click({ timeout: 3_000 })
    await expect(step).not.toHaveText(previousStep, { timeout: 2_000 })
  }).toPass({ timeout: 15_000 })

  return label
}

/** Steps the host through every book to the end of the reveal, returning
 * the number of "Next page"/"Next book" clicks made before "Finish game". */
const advanceRevealToEnd = async (hostPage: Page): Promise<number> => {
  const MAX_STEPS = 100
  for (let i = 0; i < MAX_STEPS; i++) {
    const label = await clickRevealForward(hostPage)
    if (label === 'Finish game') return i + 1
  }
  throw new Error(`reveal did not reach "Finish game" within ${MAX_STEPS} steps`)
}

export {
  advanceRevealToEnd,
  canvasDataUrl,
  clickRevealForward,
  createRoomViaUI,
  drawStroke,
  joinRoomViaUI,
  pickFirstWordOption,
  readWordOptions,
  seatOrder,
  shuffleSeats,
  startGame,
  submitCurrentDraw,
  submitDrawRound,
  submitGuess,
  waitForLobby,
}
