import { Navigate, useParams } from 'react-router'

import ConnectionBanner from '../components/ConnectionBanner'
import { Draw } from '../components/Draw'
import { Finished } from '../components/Finished'
import { Guess } from '../components/Guess'
import Loading from '../components/Loading'
import Lobby from '../components/Lobby'
import Removed from '../components/Removed'
import { Reveal } from '../components/Reveal'
import { Waiting } from '../components/Waiting'
import { Word } from '../components/Word'
import { screenFor } from '../game/screen'
import { useGameSocket } from '../game/useGameSocket'
import { useLoadingStage } from '../game/useLoadingStage'

/** Phase-based rendering, via `screenFor`. */
const Room = () => {
  const { code } = useParams<{ code: string }>()
  const { state, connection, send, retry: reconnect } = useGameSocket(code ?? '')
  const { stage, retry } = useLoadingStage(connection, reconnect)

  if (code === undefined || connection === 'gone') return <Navigate to="/" replace />
  if (connection === 'removed') return <Removed code={code} />

  if (state === null) {
    return connection === 'connecting' || connection === 'reconnecting' ? (
      <Loading code={code} stage={stage} onRetry={retry} />
    ) : null
  }

  if (stage === 'stuck') return <Loading code={code} stage="stuck" onRetry={retry} />

  const screen = screenFor(state)
  // Remount the round screens on a new round, so a screen never carries
  // draft/local state over from the round before it (see `game/drafts.ts`).
  const roundKey = state.round !== undefined ? `${state.code}:${state.round}` : undefined

  return (
    <>
      <ConnectionBanner connection={connection} />
      {screen === 'lobby' && <Lobby state={state} send={send} />}
      {screen === 'word' && <Word key={roundKey} state={state} send={send} />}
      {screen === 'draw' && <Draw key={roundKey} state={state} send={send} />}
      {screen === 'guess' && <Guess key={roundKey} state={state} send={send} />}
      {screen === 'waiting' && <Waiting state={state} send={send} />}
      {screen === 'reveal' && <Reveal state={state} send={send} />}
      {screen === 'done' && <Finished state={state} />}
    </>
  )
}

export default Room
