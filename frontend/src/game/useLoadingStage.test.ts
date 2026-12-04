import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { ConnectionStatus } from './useGameSocket'
import { useLoadingStage } from './useLoadingStage'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('useLoadingStage', () => {
  it('escalates from loading to waking to stuck the longer connection stays unopened', () => {
    const { result } = renderHook(() => useLoadingStage('connecting', vi.fn()))

    expect(result.current.stage).toBe('loading')

    act(() => vi.advanceTimersByTime(2_500))
    expect(result.current.stage).toBe('waking')

    act(() => vi.advanceTimersByTime(12_500))
    expect(result.current.stage).toBe('stuck')
  })

  it('never escalates once the connection is open', () => {
    const { result, rerender } = renderHook(
      ({ connection }: { connection: ConnectionStatus }) => useLoadingStage(connection, vi.fn()),
      { initialProps: { connection: 'connecting' } },
    )

    rerender({ connection: 'open' })
    act(() => vi.advanceTimersByTime(20_000))

    expect(result.current.stage).toBe('loading')
  })

  it('retry() calls the underlying retry and resets the clock back to loading', () => {
    const retryConnection = vi.fn()
    const { result } = renderHook(() => useLoadingStage('reconnecting', retryConnection))

    act(() => vi.advanceTimersByTime(15_000))
    expect(result.current.stage).toBe('stuck')

    act(() => result.current.retry())

    expect(retryConnection).toHaveBeenCalledTimes(1)
    expect(result.current.stage).toBe('loading')

    act(() => vi.advanceTimersByTime(2_499))
    expect(result.current.stage).toBe('loading')
  })
})
