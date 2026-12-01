import { defineConfig, devices } from '@playwright/test'

/**
 * `scripts/e2e.sh` (via `make e2e`) builds the production bundle and starts
 * the backend and `vite preview` before this ever runs, so there is no
 * `webServer` entry here -- the one Chromium-only exception is the backend
 * restart scenario, which needs to kill and respawn the backend process
 * itself, and that's only possible if something outside this config owns
 * its lifecycle.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['html', { open: 'never' }], ['list']] : 'list',
  // A round only ends once all 3 players' submissions round-trip through the
  // server and broadcast back out -- a slower CI runner needs more than the
  // 5s default for that to land.
  expect: { timeout: 10_000 },
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
})
