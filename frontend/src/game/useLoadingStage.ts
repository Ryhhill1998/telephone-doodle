import { useCallback, useEffect, useState } from 'react'

import type { ConnectionStatus } from './useGameSocket'

type LoadingStage = 'loading' | 'waking' | 'stuck'

const WAKING_DELAY_MS = 2_500
const STUCK_DELAY_MS = 15_000

interface UseLoadingStage {
  stage: LoadingStage
  retry: () => void
}

/** Escalates loading -> waking -> stuck the longer `connection` stays unopened; retry() resets the clock. */
const useLoadingStage = (connection: ConnectionStatus, retryConnection: () => void): UseLoadingStage => {
  const [stage, setStage] = useState<LoadingStage>('loading')
  const [attempt, setAttempt] = useState(0)
  // Reset during render (React's documented pattern), not in an effect, to avoid a cascading extra render.
  const [seen, setSeen] = useState({ connection, attempt })
  if (seen.connection !== connection || seen.attempt !== attempt) {
    setSeen({ connection, attempt })
    setStage('loading')
  }

  useEffect(() => {
    if (connection === 'open') return undefined

    const wakingTimer = setTimeout(() => setStage('waking'), WAKING_DELAY_MS)
    const stuckTimer = setTimeout(() => setStage('stuck'), STUCK_DELAY_MS)
    return () => {
      clearTimeout(wakingTimer)
      clearTimeout(stuckTimer)
    }
  }, [connection, attempt])

  const retry = useCallback(() => {
    setAttempt((n) => n + 1)
    retryConnection()
  }, [retryConnection])

  return { stage, retry }
}

export { useLoadingStage }
export type { LoadingStage }
