import { spawn, spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/** Mirrors the fixed ports/origins `scripts/e2e.sh` starts the backend and
 * frontend preview with. Not read from env -- same as `playwright.config.ts`'s
 * hardcoded `baseURL` -- so this also works against a backend started by hand
 * the same way, for a local `npx playwright test` run outside `make e2e`. */
const BACKEND_PORT = 8000
const BACKEND_ORIGIN = `http://127.0.0.1:${BACKEND_PORT}`
const FRONTEND_ORIGIN = 'http://127.0.0.1:4173'
const BACKEND_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'backend')

const HEALTH_CHECK_INTERVAL_MS = 300
const HEALTH_CHECK_MAX_ATTEMPTS = 100

const waitForHealthy = async (): Promise<void> => {
  for (let attempt = 0; attempt < HEALTH_CHECK_MAX_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(`${BACKEND_ORIGIN}/healthz`)
      if (response.ok) return
    } catch {
      // Not listening yet -- keep polling.
    }
    await new Promise((resolve) => setTimeout(resolve, HEALTH_CHECK_INTERVAL_MS))
  }
  const budget = (HEALTH_CHECK_MAX_ATTEMPTS * HEALTH_CHECK_INTERVAL_MS) / 1000
  throw new Error(`backend did not become healthy within ${budget}s of restarting`)
}

/** Kills and respawns the backend uvicorn process the same way
 * `scripts/e2e.sh` started it, matched by command line like that script's own
 * cleanup trap -- there's no PID to hold onto from inside a test file. Used
 * by the backend-restart scenario, the reason this suite doesn't hand
 * process lifecycle to Playwright's `webServer` option in the first place. */
const restartBackend = async (): Promise<void> => {
  spawnSync('pkill', ['-f', `uvicorn main:app.*--port ${BACKEND_PORT}`])

  const child = spawn(
    'uv',
    ['--directory', BACKEND_DIR, 'run', 'uvicorn', 'main:app', '--host', '127.0.0.1', '--port', String(BACKEND_PORT)],
    { env: { ...process.env, ALLOWED_ORIGINS: FRONTEND_ORIGIN }, detached: true, stdio: 'ignore' },
  )
  child.unref()

  await waitForHealthy()
}

export { BACKEND_ORIGIN, restartBackend }
