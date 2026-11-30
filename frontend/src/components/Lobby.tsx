import { useState } from 'react'
import { Link } from 'react-router'

import type { GameState, OutgoingMessage } from '../game/types'
import { BackIcon, CopyIcon, CrossIcon, ShuffleIcon } from './icons'

/** Section 1 of the product spec: "The host starts the game (min 3
 * players; no joining after start)." */
const MIN_PLAYERS_TO_START = 3

const AVATAR_COLORS = ['#FFD95A', '#BFD7FF', '#FFC9BC', '#CDEBC8', '#E3D4FF']

interface LobbyProps {
  state: GameState
  send: (message: OutgoingMessage) => void
}

const Lobby = ({ state, send }: LobbyProps) => {
  const [copied, setCopied] = useState(false)
  const isHost = state.you === state.host
  const host = state.players.find((player) => player.host)
  const canStart = state.players.length >= MIN_PLAYERS_TO_START

  const handleCopy = () => {
    void navigator.clipboard.writeText(state.code).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <section className="screen" style={{ padding: '16px 24px 24px' }}>
      <div className="row between">
        <Link to="/" className="xbtn" style={{ marginLeft: -12, width: 44 }} aria-label="Back to home">
          <BackIcon />
        </Link>
        <span style={{ fontSize: 17, fontWeight: 600 }}>Lobby</span>
        <span style={{ width: 44 }} />
      </div>

      <div className="hero">
        <span className="eyebrow">Room code</span>
        <span className="big">{state.code}</span>
        <button type="button" className="copy" onClick={handleCopy}>
          <CopyIcon />
          <span>{copied ? 'Copied' : 'Copy code'}</span>
        </button>
        <small>Everyone joins with this code</small>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="row">
          <h2 style={{ fontSize: 20 }}>Players</h2>
          <span className="sub" style={{ fontSize: 14 }}>
            {state.players.length} of 10
          </span>
          <span className="spacer" />
          {isHost && (
            <button type="button" className="btn ghost sm" onClick={() => send({ type: 'shuffle_seats' })}>
              <ShuffleIcon />
              Shuffle order
            </button>
          )}
        </div>

        <div className="card list">
          {state.players.map((player, i) => {
            const isYou = player.idx === state.you
            const tag = isYou ? (player.host ? 'You, host' : 'You') : player.host ? 'Host' : null

            return (
              <div className="li" key={player.idx}>
                <span className="seat">{i + 1}</span>
                <span className="av" style={{ background: AVATAR_COLORS[player.idx % AVATAR_COLORS.length] }}>
                  {player.name[0]}
                </span>
                <span className="name">{player.name}</span>
                {tag !== null && <span className="tag">{tag}</span>}
                <span className="spacer" />
                <span className={`status${player.connected ? '' : ' off'}`}>
                  <i />
                  {player.connected ? 'Online' : 'Offline'}
                </span>
                {isHost && !player.host && (
                  <button
                    type="button"
                    className="xbtn"
                    aria-label={`Remove ${player.name}`}
                    onClick={() => send({ type: 'kick_player', player_id: player.idx })}
                  >
                    <CrossIcon />
                  </button>
                )}
              </div>
            )
          })}
        </div>

        <p className="hint" style={{ textAlign: 'left' }}>
          Books are passed down this list, and the last player passes to the first.
          {isHost ? ' Tap the cross to remove someone.' : ''}
        </p>
      </div>

      <div className="spacer" />

      {isHost ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
          <button type="button" className="btn" disabled={!canStart} onClick={() => send({ type: 'start' })}>
            Start game
          </button>
          {!canStart && <p className="hint" style={{ fontSize: 14 }}>You need at least 3 players.</p>}
        </div>
      ) : (
        <div className="follow">Waiting for {host?.name ?? 'the host'} to start the game.</div>
      )}
    </section>
  )
}

export default Lobby
