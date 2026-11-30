import { AVATAR_COLORS } from './avatar'
import { FinishedIcon } from './icons'
import type { GameState, OutgoingMessage } from '../game/types'
import { RoundHeader } from './RoundHeader'

interface WaitingProps {
  state: GameState
  send: (message: OutgoingMessage) => void
}

/** Shown once this seat has submitted, until every player has. */
const Waiting = ({ state, send }: WaitingProps) => {
  const round = state.round ?? 0
  const isHost = state.you === state.host
  const doneCount = state.players.filter((player) => player.submitted).length
  const total = state.players.length
  const progressPercent = total > 0 ? Math.round((doneCount / total) * 100) : 0

  return (
    <section className="screen">
      <RoundHeader round={round} roundCount={state.round_count ?? 1} code={state.code} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
        <h1 className="h1">Nice one! Waiting for everyone</h1>
        <p className="sub">The round ends when every page is in. No rush.</p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span style={{ fontSize: 14, fontWeight: 600 }}>
          {doneCount} of {total} finished
        </span>
        <div className="bar" aria-hidden="true">
          <i style={{ width: `${progressPercent}%` }} />
        </div>
      </div>

      <div className="card list">
        {state.players.map((player) => {
          const status = player.submitted ? 'done' : !player.connected ? 'offline' : 'working'
          const text = player.submitted
            ? player.idx === state.you
              ? 'Done (you)'
              : 'Done'
            : !player.connected
              ? 'Disconnected'
              : 'Drawing'

          return (
            <div className="li" key={player.idx}>
              <span className="av" style={{ background: AVATAR_COLORS[player.idx % AVATAR_COLORS.length] }}>
                {player.name[0]}
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span className="name">{player.name}</span>
                <span className="status" style={{ fontSize: 13 }}>
                  {text}
                </span>
              </div>
              <span className="spacer" />
              {status === 'done' && <FinishedIcon />}
              {status === 'working' && (
                <span className="spin" style={{ width: 24, height: 24, color: 'var(--ink)' }} role="img" aria-label="Still working" />
              )}
              {status === 'offline' &&
                (isHost ? (
                  <button
                    type="button"
                    className="btn sm"
                    style={{ background: 'transparent', color: 'var(--primary)', border: '1.5px solid var(--primary)' }}
                    onClick={() => send({ type: 'skip_player', player_id: player.idx })}
                  >
                    Skip
                  </button>
                ) : (
                  <span className="status off">
                    <i />
                    Offline
                  </span>
                ))}
            </div>
          )
        })}
      </div>

      {isHost && (
        <p className="hint" style={{ textAlign: 'left' }}>
          As host, you can skip anyone who has lost their connection. They get a blank page.
        </p>
      )}
    </section>
  )
}

export { Waiting }
export type { WaitingProps }
