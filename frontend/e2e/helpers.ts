import { expect } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

/** Everything here drives the real UI the way a player would -- accessible
 * labels and button text, the same names used by `frontend/src`'s components
 * -- except where the content is inherently unpredictable (the dealt word
 * options), where a structural selector is the only option. */

const ROOM_CODE_PATTERN = /\/room\/([A-Z]{4})$/

const createRoomViaUI = async (page: Page, name: string): Promise<string> => {
  await page.goto('/')
  await page.getByLabel('Your name').fill(name)
  await page.getByRole('button', { name: 'Create a room' }).click()
  await page.waitForURL(ROOM_CODE_PATTERN)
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

  await page.getByRole('button', { name: 'Done' }).click()
}

const submitGuess = async (page: Page, text: string): Promise<void> => {
  await page.getByLabel('Your guess').fill(text)
  await page.getByRole('button', { name: 'Done' }).click()
}

/** Clicks the host's single forward control, whatever it's currently
 * labelled ("Next page" mid-book, "Next book"/"Finish game" at its end). */
const clickRevealForward = async (hostPage: Page): Promise<string> => {
  const button = hostPage.getByRole('button', { name: /^(Next page|Next book|Finish game)$/ })
  const label = await button.innerText()
  // Every one of these clicks triggers a broadcast-driven re-render; `force`
  // skips Playwright's visual-stability wait, which otherwise sometimes loses
  // the race against that re-render and burns most of the test's timeout
  // budget retrying.
  if (label === 'Finish game') {
    // This click's own broadcast unmounts the button entirely (swaps to the
    // Finished screen) rather than updating it in place, so a lost race
    // leaves Playwright retrying a selector that will never match again --
    // bound the click and confirm completion via the Finished heading
    // instead of trusting the click itself to resolve.
    await button.click({ force: true, timeout: 5_000 }).catch(() => {})
    await hostPage.getByRole('heading', { name: "That's a wrap!" }).waitFor()
    return label
  }

  await button.click({ force: true })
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
  submitDrawRound,
  submitGuess,
  waitForLobby,
}
