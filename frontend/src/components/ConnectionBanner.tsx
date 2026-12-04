import type { ConnectionStatus } from '../game/useGameSocket'

interface ConnectionBannerProps {
  connection: ConnectionStatus
}

/** Only shown once a screen already has content; see `Loading` for the no-content-yet states. */
const ConnectionBanner = ({ connection }: ConnectionBannerProps) => {
  if (connection !== 'reconnecting') return null

  return (
    <div className="banner" role="status">
      <span className="spin" aria-hidden="true" />
      Reconnecting...
    </div>
  )
}

export default ConnectionBanner
