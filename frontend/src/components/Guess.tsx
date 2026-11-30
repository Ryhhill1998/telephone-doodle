import { useState } from 'react'

import { clearDraft, draftKey, loadDraft, saveDraft } from '../game/drafts'
import type { GameState, OutgoingMessage } from '../game/types'
import { RoundHeader } from './RoundHeader'
import { StrokeView } from './StrokeView'

const MAX_GUESS_LENGTH = 100

interface GuessProps {
  state: GameState
  send: (message: OutgoingMessage) => void
}

/** An odd round: the previous page is a drawing, and this seat writes a guess. */
const Guess = ({ state, send }: GuessProps) => {
  const round = state.round ?? 0
  const key = draftKey('guess', state.code, round, state.you)

  const [text, setText] = useState(() => loadDraft<string>(key) ?? '')

  const handleChange = (value: string): void => {
    setText(value)
    saveDraft(key, value)
  }

  const handleDone = (): void => {
    const trimmed = text.trim()
    if (!trimmed) return
    send({ type: 'submit_page', kind: 'text', text: trimmed })
    clearDraft(key)
  }

  const previous = state.previous ?? null

  return (
    <section className="screen">
      <RoundHeader round={round} roundCount={state.round_count ?? 1} code={state.code} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
        <h1 className="h1">What do you think this is?</h1>
        <p className="sub">Write a short guess. Funny guesses are welcome.</p>
      </div>

      {previous?.skipped === true ? (
        <div
          className="canvaswrap"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', aspectRatio: '4 / 3' }}
        >
          <p className="hint" style={{ padding: '0 20px' }}>
            This page was left blank. The last player was skipped.
          </p>
        </div>
      ) : (
        <StrokeView strokes={previous?.strokes ?? null} label="Previous drawing" />
      )}

      <div className="field" style={{ marginTop: 4 }}>
        <label className="label" htmlFor="guess-text">
          Your guess
        </label>
        <input
          className="inp"
          id="guess-text"
          maxLength={MAX_GUESS_LENGTH}
          placeholder="e.g. A duck on a surfboard"
          autoComplete="off"
          value={text}
          onChange={(event) => handleChange(event.target.value)}
        />
      </div>

      <div className="spacer" />
      <button type="button" className="btn" disabled={!text.trim()} onClick={handleDone}>
        Done
      </button>
    </section>
  )
}

export { Guess }
export type { GuessProps }
