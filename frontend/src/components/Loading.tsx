import { Link } from 'react-router'

import type { LoadingStage } from '../game/useLoadingStage'
import { BackIcon, WarningIcon } from './icons'

interface LoadingProps {
  code: string
  stage: LoadingStage
  onRetry: () => void
}

const Loading = ({ code, stage, onRetry }: LoadingProps) => {
  if (stage === 'stuck') {
    const failMessage = `We couldn't load room ${code}.`

    return (
      <section className="loadpage" role="alert">
        <Link to="/" className="back">
          <BackIcon />
          Back to Home
        </Link>
        <div className="wrap">
          <p className="err" role="alert">
            <WarningIcon />
            {failMessage}
          </p>
          <button type="button" className="btn" onClick={onRetry}>
            Try again
          </button>
        </div>
      </section>
    )
  }

  const message = stage === 'waking' ? 'Waking things up. This can take a few seconds.' : `Loading room ${code}...`

  return (
    <section className="loadpage" role="status">
      <div className="wrap">
        <span className="spin-lg" aria-hidden="true" />
        <p className="msg">{message}</p>
      </div>
    </section>
  )
}

export default Loading
