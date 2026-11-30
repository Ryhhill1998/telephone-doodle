import { Navigate, useParams } from 'react-router'

import ConnectionBanner from '../components/ConnectionBanner'
import { Draw } from '../components/Draw'
import { Guess } from '../components/Guess'
import Lobby from '../components/Lobby'
import Removed from '../components/Removed'
import { Waiting } from '../components/Waiting'
import { Word } from '../components/Word'
import { screenFor } from '../game/screen'
import { useGameSocket } from '../game/useGameSocket'

/**
 * Phase-based rendering, via `screenFor`. Reveal and Finished arrive in
 * Step 11.
 */
const Room = () => {
  const { code } = useParams<{ code: string }>()
  const { state, connection, send } = useGameSocket(code ?? '')

  if (code === undefined || connection === 'gone') return <Navigate to="/" replace />
  if (connection === 'removed') return <Removed code={code} />

  const screen = state === null ? null : screenFor(state)
  // Remount the round screens on a new round, so a screen never carries
  // draft/local state over from the round before it (see `game/drafts.ts`).
  const roundKey = state !== null && state.round !== undefined ? `${state.code}:${state.round}` : undefined

  return (
    <>
      <ConnectionBanner connection={connection} />
      {state !== null && screen === 'lobby' && <Lobby state={state} send={send} />}
      {state !== null && screen === 'word' && <Word key={roundKey} state={state} send={send} />}
      {state !== null && screen === 'draw' && <Draw key={roundKey} state={state} send={send} />}
      {state !== null && screen === 'guess' && <Guess key={roundKey} state={state} send={send} />}
      {state !== null && screen === 'waiting' && <Waiting state={state} send={send} />}
    </>
  )
}

export default Room
