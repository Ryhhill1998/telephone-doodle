import { Navigate, useParams } from 'react-router'

import ConnectionBanner from '../components/ConnectionBanner'
import Lobby from '../components/Lobby'
import Removed from '../components/Removed'
import { useGameSocket } from '../game/useGameSocket'

/**
 * Phase-based rendering: only `lobby` is built here (Step 8). Later steps
 * add Word, Draw, Waiting, Guess, Reveal and Finished for the other phases.
 */
const Room = () => {
  const { code } = useParams<{ code: string }>()
  const { state, connection, send } = useGameSocket(code ?? '')

  if (code === undefined || connection === 'gone') return <Navigate to="/" replace />
  if (connection === 'removed') return <Removed code={code} />

  return (
    <section className="screen">
      <ConnectionBanner connection={connection} />
      {state !== null && state.phase === 'lobby' && <Lobby state={state} send={send} />}
    </section>
  )
}

export default Room
