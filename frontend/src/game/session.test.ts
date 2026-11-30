import { beforeEach, describe, expect, it } from 'vitest'

import { clearSession, loadSession, saveSession } from './session'

beforeEach(() => {
  localStorage.clear()
})

describe('session', () => {
  it('returns null when nothing is saved', () => {
    expect(loadSession()).toBeNull()
  })

  it('round-trips a saved session', () => {
    saveSession({ code: 'ABCD', token: 'secret' })

    expect(loadSession()).toEqual({ code: 'ABCD', token: 'secret' })
  })

  it('returns null for malformed JSON', () => {
    localStorage.setItem('td:seat', 'not json')

    expect(loadSession()).toBeNull()
  })

  it('returns null after clearing', () => {
    saveSession({ code: 'ABCD', token: 'secret' })
    clearSession()

    expect(loadSession()).toBeNull()
  })
})
