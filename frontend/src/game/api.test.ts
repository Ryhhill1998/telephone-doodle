import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createRoom, joinRoom } from './api'

const jsonResponse = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('createRoom', () => {
  it('posts the name and returns the room on success', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse(200, { code: 'ABCD', token: 'tok', player_id: 0 }))

    const result = await createRoom('Jo')

    expect(result).toEqual({ ok: true, data: { code: 'ABCD', token: 'tok', playerId: 0 } })
    expect(vi.mocked(fetch)).toHaveBeenCalledWith(
      expect.stringContaining('/api/rooms'),
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ name: 'Jo' }) }),
    )
  })

  it.each([
    [429, 'rate_limited'],
    [503, 'server_full'],
    [400, 'invalid'],
  ])('maps a %i response to %s', async (status, error) => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse(status, { detail: 'nope' }))

    const result = await createRoom('Jo')

    expect(result).toEqual({ ok: false, error })
  })
})

describe('joinRoom', () => {
  it('posts the name to the room and returns the seat on success', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse(200, { token: 'tok', player_id: 1 }))

    const result = await joinRoom('ABCD', 'Mia')

    expect(result).toEqual({ ok: true, data: { token: 'tok', playerId: 1 } })
    expect(vi.mocked(fetch)).toHaveBeenCalledWith(
      expect.stringContaining('/api/rooms/ABCD/join'),
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ name: 'Mia' }) }),
    )
  })

  it('maps a 404 response to room_not_found', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse(404, { detail: 'no such room' }))

    const result = await joinRoom('ABCD', 'Mia')

    expect(result).toEqual({ ok: false, error: 'room_not_found' })
  })
})
