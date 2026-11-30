import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearDraft, draftKey, loadDraft, saveDraft } from './drafts'

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('draftKey', () => {
  it('builds distinct keys per kind, room, round and seat', () => {
    const keys = new Set([
      draftKey('draw', 'ABCD', 0, 0),
      draftKey('guess', 'ABCD', 0, 0),
      draftKey('draw', 'ABCD', 1, 0),
      draftKey('draw', 'ABCD', 0, 1),
      draftKey('draw', 'WXYZ', 0, 0),
    ])
    expect(keys.size).toBe(5)
  })
})

describe('saveDraft / loadDraft / clearDraft', () => {
  it('round-trips a saved value', () => {
    const key = draftKey('guess', 'ABCD', 1, 2)
    saveDraft(key, 'a duck on a surfboard')
    expect(loadDraft(key)).toBe('a duck on a surfboard')
  })

  it('round-trips a non-primitive value', () => {
    const key = draftKey('draw', 'ABCD', 0, 0)
    const strokes = { v: 1, w: 800, h: 600, ops: [{ t: 'brush', c: '#1E2330', s: 4, p: [[0.1, 0.1]] }] }
    saveDraft(key, strokes)
    expect(loadDraft(key)).toEqual(strokes)
  })

  it('returns null when nothing has been saved', () => {
    expect(loadDraft(draftKey('draw', 'ABCD', 0, 0))).toBeNull()
  })

  it('returns null for corrupted storage instead of throwing', () => {
    const key = draftKey('draw', 'ABCD', 0, 0)
    localStorage.setItem(key, 'not json')
    expect(loadDraft(key)).toBeNull()
  })

  it('clear removes the draft', () => {
    const key = draftKey('draw', 'ABCD', 0, 0)
    saveDraft(key, 'x')
    clearDraft(key)
    expect(loadDraft(key)).toBeNull()
  })

  it('expires and removes a draft older than 24 hours', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    const key = draftKey('draw', 'ABCD', 0, 0)
    saveDraft(key, 'stale')

    vi.setSystemTime(new Date('2026-01-02T00:00:01Z'))
    expect(loadDraft(key)).toBeNull()
    expect(localStorage.getItem(key)).toBeNull()
  })

  it('keeps a draft saved just under 24 hours ago', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    const key = draftKey('draw', 'ABCD', 0, 0)
    saveDraft(key, 'fresh')

    vi.setSystemTime(new Date('2026-01-01T23:59:00Z'))
    expect(loadDraft(key)).toBe('fresh')
  })
})
