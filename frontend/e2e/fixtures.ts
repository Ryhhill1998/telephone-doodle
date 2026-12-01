import { test as base } from '@playwright/test'
import type { Browser, BrowserContext, Page } from '@playwright/test'

/** One browser context (its own `localStorage`, so its own saved seat) and
 * the page in it -- the unit scenarios drive as "a player". */
interface Player {
  context: BrowserContext
  page: Page
}

/** Scenario (1)'s three browser contexts as three players: the only way to
 * test the canvas, the sockets and multi-player sync together. */
const PLAYER_COUNT = 3

const openPlayer = async (browser: Browser): Promise<Player> => {
  const context = await browser.newContext()
  const page = await context.newPage()
  return { context, page }
}

const test = base.extend<{ players: Player[] }>({
  players: async ({ browser }, use) => {
    const players = await Promise.all(
      Array.from({ length: PLAYER_COUNT }, () => openPlayer(browser)),
    )
    await use(players)
    await Promise.all(players.map((player) => player.context.close()))
  },
})

export { test }
export type { Player }
