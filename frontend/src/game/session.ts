/**
 * The one seat a player is currently in, persisted so a refresh, a locked
 * phone or closing the tab can rejoin it (see the product spec's robustness
 * requirements). v0 only ever tracks one active seat at a time.
 */

const STORAGE_KEY = 'td:seat'

interface Session {
  code: string
  token: string
}

const loadSession = (): Session | null => {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (raw === null) return null

  try {
    const parsed: unknown = JSON.parse(raw)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      typeof (parsed as Session).code === 'string' &&
      typeof (parsed as Session).token === 'string'
    ) {
      return parsed as Session
    }
  } catch {
    // fall through to null below
  }
  return null
}

const saveSession = (session: Session): void => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
}

const clearSession = (): void => {
  localStorage.removeItem(STORAGE_KEY)
}

export { clearSession, loadSession, saveSession }
export type { Session }
