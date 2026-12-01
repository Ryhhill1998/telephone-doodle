import { defineConfig, devices } from '@playwright/test'

/**
 * `scripts/e2e.sh` (via `make e2e`) builds the production bundle and starts
 * the backend and `vite preview` before this ever runs, so there is no
 * `webServer` entry here -- the backend-restart scenario needs to kill and
 * respawn the backend process itself, and that's only possible if something
 * outside this config owns its lifecycle.
 *
 * WebKit only runs `full-game.spec.ts`: it's the one scenario that actually
 * exercises canvas/pointer drawing, the real cross-browser risk (and the one
 * that caught genuine WebKit-only bugs in PR1). Every other scenario is
 * backend/socket behaviour that doesn't vary by rendering engine, so running
 * it twice was pure cost -- it was doubling the whole suite's runtime for no
 * extra coverage.
 */
export default defineConfig({
  testDir: './e2e',
  // A full 3-player game -- lobby, shuffle, 3 rounds of real pointer-drag
  // drawing across 3 contexts, a full reveal walkthrough -- genuinely takes
  // longer than Playwright's 30s default, especially under CI's CPU
  // contention from running 3 contexts' worth of drawing at once.
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['html', { open: 'never' }], ['list']] : 'list',
  // A round only ends once all 3 players' submissions round-trip through the
  // server and broadcast back out -- a slower, CPU-contended CI runner needs
  // more than the 5s default for that to land.
  expect: { timeout: 15_000 },
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, testMatch: /full-game\.spec\.ts/ },
  ],
})
