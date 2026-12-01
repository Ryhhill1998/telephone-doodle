import { useState } from 'react'
import { useNavigate } from 'react-router'

import { createRoom } from '../game/api'
import { clearSession, saveSession } from '../game/session'
import type { GameState } from '../game/types'
import { AVATAR_COLORS } from './avatar'

interface FinishedProps {
  state: GameState
}

/** "That's a wrap": every book's tile, then Play again (a brand new room). */
const Finished = ({ state }: FinishedProps) => {
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)

  const myName = state.players.find((player) => player.idx === state.you)?.name ?? ''

  const handlePlayAgain = async (): Promise<void> => {
    setSubmitting(true)
    const result = await createRoom(myName)
    setSubmitting(false)
    if (!result.ok) return

    clearSession()
    saveSession({ code: result.data.code, token: result.data.token })
    navigate(`/room/${result.data.code}`)
  }

  return (
    <section className="screen" style={{ paddingTop: 64, gap: 32 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h1 className="h1 big">That&apos;s a wrap!</h1>
        <p className="sub">
          {state.players.length} books, {state.reveal?.books.reduce((total, book) => total + book.pages.length, 0) ?? 0}{' '}
          pages, and at least one very confused drawing.
        </p>
      </div>

      <div className="books">
        {state.players.map((player) => (
          <div className="book" key={player.idx}>
            <div className="b" style={{ background: AVATAR_COLORS[player.idx % AVATAR_COLORS.length] }}>
              {player.name[0]}
            </div>
            {player.name}
          </div>
        ))}
      </div>

      <div className="spacer" />
      <button type="button" className="btn" disabled={submitting} onClick={() => void handlePlayAgain()}>
        Play again
      </button>
    </section>
  )
}

export { Finished }
export type { FinishedProps }
