import { useEffect, useState } from 'react'

import type { ConnectionStatus } from '../game/useGameSocket'

/** Cloud Run and Neon cold starts: section 4 of the UI design brief wants a
 * friendlier message than "Reconnecting..." once the first connection is
 * taking a while. */
const WAKING_UP_DELAY_MS = 2_500

interface ConnectionBannerProps {
  connection: ConnectionStatus
}

const ConnectionBanner = ({ connection }: ConnectionBannerProps) => {
  const [showWakingUp, setShowWakingUp] = useState(false)

  useEffect(() => {
    if (connection !== 'connecting') return undefined

    const timer = setTimeout(() => setShowWakingUp(true), WAKING_UP_DELAY_MS)
    return () => clearTimeout(timer)
  }, [connection])

  if (connection === 'reconnecting') {
    return (
      <div className="banner" role="status">
        <span className="spin" aria-hidden="true" />
        Reconnecting...
      </div>
    )
  }

  if (connection === 'connecting' && showWakingUp) {
    return (
      <div className="banner" role="status">
        <span className="spin" aria-hidden="true" />
        Waking things up. This can take a few seconds.
      </div>
    )
  }

  return null
}

export default ConnectionBanner
