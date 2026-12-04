import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { loadSession, saveSession } from './session'
import { useGameSocket } from './useGameSocket'

class FakeWebSocket {
  static readonly CONNECTING = 0
  static readonly OPEN = 1
  static readonly CLOSING = 2
  static readonly CLOSED = 3

  readyState = FakeWebSocket.CONNECTING
  sent: string[] = []
  url: string
  onopen: (() => void) | null = null
  onclose: ((event: { code: number }) => void) | null = null
  onmessage: ((event: { data: string }) => void) | null = null

  constructor(url: string) {
    this.url = url
    instances.push(this)
  }

  send(data: string) {
    this.sent.push(data)
  }

  close() {
    this.readyState = FakeWebSocket.CLOSED
  }

  open() {
    this.readyState = FakeWebSocket.OPEN
    this.onopen?.()
  }

  message(payload: unknown) {
    this.onmessage?.({ data: JSON.stringify(payload) })
  }

  drop(code: number) {
    this.readyState = FakeWebSocket.CLOSED
    this.onclose?.({ code })
  }
}

let instances: FakeWebSocket[] = []

beforeEach(() => {
  instances = []
  localStorage.clear()
  vi.stubGlobal('WebSocket', FakeWebSocket)
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('useGameSocket', () => {
  it('connects with the saved token and reports open once the socket opens', () => {
    saveSession({ code: 'ABCD', token: 'tok-1' })

    const { result } = renderHook(() => useGameSocket('ABCD'))

    expect(result.current.connection).toBe('connecting')
    expect(instances).toHaveLength(1)
    expect(instances[0].url).toContain('/ws/ABCD?token=tok-1')

    act(() => instances[0].open())

    expect(result.current.connection).toBe('open')
  })

  it('exposes the latest state message', () => {
    saveSession({ code: 'ABCD', token: 'tok-1' })
    const { result } = renderHook(() => useGameSocket('ABCD'))
    act(() => instances[0].open())

    act(() =>
      instances[0].message({ type: 'state', phase: 'lobby', code: 'ABCD', you: 0, host: 0, players: [] }),
    )

    expect(result.current.state).toEqual({ phase: 'lobby', code: 'ABCD', you: 0, host: 0, players: [] })
  })

  it('reconnects immediately after a 1012 close', () => {
    saveSession({ code: 'ABCD', token: 'tok-1' })
    renderHook(() => useGameSocket('ABCD'))
    act(() => instances[0].open())

    act(() => instances[0].drop(1012))
    expect(instances).toHaveLength(1)

    act(() => vi.advanceTimersByTime(0))
    expect(instances).toHaveLength(2)
  })

  it('backs off with increasing delay across consecutive failed reconnects', () => {
    saveSession({ code: 'ABCD', token: 'tok-1' })
    renderHook(() => useGameSocket('ABCD'))
    act(() => instances[0].open())

    // First drop: base delay (500ms).
    act(() => instances[0].drop(1000))
    act(() => vi.advanceTimersByTime(499))
    expect(instances).toHaveLength(1)
    act(() => vi.advanceTimersByTime(1))
    expect(instances).toHaveLength(2)

    // The retry never opens before dropping again: delay doubles (1000ms).
    act(() => instances[1].drop(1000))
    act(() => vi.advanceTimersByTime(999))
    expect(instances).toHaveLength(2)
    act(() => vi.advanceTimersByTime(1))
    expect(instances).toHaveLength(3)
  })

  it('resets the backoff after a successful reconnect', () => {
    saveSession({ code: 'ABCD', token: 'tok-1' })
    renderHook(() => useGameSocket('ABCD'))
    act(() => instances[0].open())

    act(() => instances[0].drop(1000))
    act(() => vi.advanceTimersByTime(500))
    expect(instances).toHaveLength(2)

    act(() => instances[1].open())
    act(() => instances[1].drop(1000))
    act(() => vi.advanceTimersByTime(500))
    expect(instances).toHaveLength(3)
  })

  it('reconnects immediately when the tab becomes visible again', () => {
    saveSession({ code: 'ABCD', token: 'tok-1' })
    renderHook(() => useGameSocket('ABCD'))
    act(() => instances[0].open())
    act(() => instances[0].drop(1000))
    expect(instances).toHaveLength(1)

    act(() => document.dispatchEvent(new Event('visibilitychange')))

    expect(instances).toHaveLength(2)
  })

  it('reconnects immediately on the online event', () => {
    saveSession({ code: 'ABCD', token: 'tok-1' })
    renderHook(() => useGameSocket('ABCD'))
    act(() => instances[0].open())
    act(() => instances[0].drop(1000))
    expect(instances).toHaveLength(1)

    act(() => window.dispatchEvent(new Event('online')))

    expect(instances).toHaveLength(2)
  })

  it('retry() reconnects immediately, skipping the backoff delay', () => {
    saveSession({ code: 'ABCD', token: 'tok-1' })
    const { result } = renderHook(() => useGameSocket('ABCD'))
    act(() => instances[0].open())
    act(() => instances[0].drop(1000))
    expect(instances).toHaveLength(1)

    act(() => result.current.retry())

    expect(instances).toHaveLength(2)
  })

  it('send() writes JSON once the socket is open, and does nothing before that', () => {
    saveSession({ code: 'ABCD', token: 'tok-1' })
    const { result } = renderHook(() => useGameSocket('ABCD'))

    result.current.send({ type: 'start' })
    expect(instances[0].sent).toHaveLength(0)

    act(() => instances[0].open())
    result.current.send({ type: 'start' })

    expect(instances[0].sent).toEqual([JSON.stringify({ type: 'start' })])
  })

  it('reports closed and never connects without a matching saved session', () => {
    saveSession({ code: 'WXYZ', token: 'tok-1' })

    const { result } = renderHook(() => useGameSocket('ABCD'))

    expect(result.current.connection).toBe('closed')
    expect(instances).toHaveLength(0)
  })

  it('reports removed and clears the session when kicked (4403), and never reconnects', () => {
    saveSession({ code: 'ABCD', token: 'tok-1' })
    const { result } = renderHook(() => useGameSocket('ABCD'))
    act(() => instances[0].open())

    act(() => instances[0].drop(4403))

    expect(result.current.connection).toBe('removed')
    expect(loadSession()).toBeNull()
    act(() => vi.advanceTimersByTime(10_000))
    expect(instances).toHaveLength(1)
  })

  it.each([
    ['an invalid token', 4401],
    ['the room being gone', 4404],
  ])('reports gone and clears the session on %s, and never reconnects', (_label, code) => {
    saveSession({ code: 'ABCD', token: 'tok-1' })
    const { result } = renderHook(() => useGameSocket('ABCD'))
    act(() => instances[0].open())

    act(() => instances[0].drop(code))

    expect(result.current.connection).toBe('gone')
    expect(loadSession()).toBeNull()
    act(() => vi.advanceTimersByTime(10_000))
    expect(instances).toHaveLength(1)
  })
})
