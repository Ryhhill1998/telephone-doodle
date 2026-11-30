import { useRef, useState } from 'react'

import { clearDraft, draftKey, loadDraft, saveDraft } from '../game/drafts'
import type { GameState, OutgoingMessage, Strokes } from '../game/types'
import { serialiseStrokes } from '../lib/strokes'
import { DrawingCanvas } from './DrawingCanvas'
import { RoundHeader } from './RoundHeader'

interface DrawProps {
  state: GameState
  send: (message: OutgoingMessage) => void
}

/** A drawing round: round 0 draws the player's own picked word, later even
 * rounds draw the previous page's guess (see `game/screen.ts`).
 *
 * `DrawingCanvas` only ever reads `initialStrokes` once, at mount, so the
 * restored draft is a ref here too: there's nothing for this screen to
 * re-render on while drawing, only the final value Done needs to send. */
const Draw = ({ state, send }: DrawProps) => {
  const round = state.round ?? 0
  const key = draftKey('draw', state.code, round, state.you)

  const [initialStrokes] = useState<Strokes>(() => loadDraft<Strokes>(key) ?? serialiseStrokes([]))
  const currentStrokesRef = useRef<Strokes>(initialStrokes)

  const handleChange = (next: Strokes): void => {
    currentStrokesRef.current = next
    saveDraft(key, next)
  }

  const handleDone = (): void => {
    send({ type: 'submit_page', kind: 'strokes', strokes: currentStrokesRef.current })
    clearDraft(key)
  }

  const isFirstDraw = round === 0
  const previous = state.previous ?? null

  const note = isFirstDraw ? (
    <div className="note">
      <span className="eyebrow">Your word, now draw it</span>
      <span className="w">{state.word}</span>
      <span className="s">Everyone else only sees your drawing.</span>
    </div>
  ) : previous?.skipped === true ? (
    <div className="note soft">
      <span className="eyebrow">Draw this guess</span>
      <span className="w">Left blank</span>
      <span className="s">
        The last player was skipped, so there&apos;s no guess to go on. Draw whatever you like.
      </span>
    </div>
  ) : (
    <div className="note soft">
      <span className="eyebrow">Draw this guess</span>
      <span className="w">{previous?.text}</span>
      <span className="s">Do your best. Wobbly lines are welcome.</span>
    </div>
  )

  return (
    <section className="screen" style={{ gap: 14 }}>
      <RoundHeader round={round} roundCount={state.round_count ?? 1} code={state.code} />
      {note}
      <DrawingCanvas initialStrokes={initialStrokes} onChange={handleChange} />
      <div className="spacer" />
      <button type="button" className="btn" onClick={handleDone}>
        Done
      </button>
    </section>
  )
}

export { Draw }
export type { DrawProps }
