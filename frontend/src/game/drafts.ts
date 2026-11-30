/** Draft drawings and guesses saved to `localStorage` so a refresh, a locked
 * phone, an accidental exit or a deploy-triggered reconnect restores unsaved
 * work mid-round (see the product spec's "drafts survive interruptions"
 * requirement). Keyed by room code, round and seat; cleared on submit;
 * ignored (and removed) once older than 24 hours. */

const TTL_MS = 24 * 60 * 60 * 1000

interface StoredDraft<T> {
  savedAt: number
  value: T
}

const draftKey = (kind: 'draw' | 'guess', code: string, round: number, seat: number): string =>
  `td:draft:${kind}:${code}:${round}:${seat}`

const saveDraft = <T>(key: string, value: T): void => {
  const stored: StoredDraft<T> = { savedAt: Date.now(), value }
  localStorage.setItem(key, JSON.stringify(stored))
}

const loadDraft = <T>(key: string): T | null => {
  const raw = localStorage.getItem(key)
  if (raw === null) return null

  try {
    const parsed = JSON.parse(raw) as Partial<StoredDraft<T>>
    if (typeof parsed.savedAt !== 'number') return null
    if (Date.now() - parsed.savedAt > TTL_MS) {
      localStorage.removeItem(key)
      return null
    }
    return parsed.value ?? null
  } catch {
    return null
  }
}

const clearDraft = (key: string): void => {
  localStorage.removeItem(key)
}

export { clearDraft, draftKey, loadDraft, saveDraft }
