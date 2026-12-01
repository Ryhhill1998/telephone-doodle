import { useEffect } from 'react'

import type { GameState, OutgoingMessage } from '../game/types'
import { AVATAR_COLORS } from './avatar'
import { StrokeView } from './StrokeView'

interface RevealProps {
  state: GameState
  send: (message: OutgoingMessage) => void
}

/**
 * The shared reveal pointer (`state.reveal`). Only the host's `reveal_next`/
 * `reveal_prev`/`finish_reveal` move it (enforced server-side); everyone else
 * just renders wherever it points, so every screen always matches.
 */
const Reveal = ({ state, send }: RevealProps) => {
  const reveal = state.reveal
  const isHost = state.you === state.host

  useEffect(() => {
    if (!isHost || reveal === undefined) return

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'ArrowLeft') send({ type: 'reveal_prev' })
      else if (event.key === 'ArrowRight') {
        const lastStep = reveal.books[reveal.book].pages.length
        const lastBook = reveal.books.length - 1
        if (reveal.book === lastBook && reveal.step === lastStep) send({ type: 'finish_reveal' })
        else send({ type: 'reveal_next' })
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isHost, reveal, send])

  if (reveal === undefined) return null

  const book = reveal.books[reveal.book]
  const ownerName = state.players.find((player) => player.idx === book.owner)?.name ?? ''
  const totalSteps = book.pages.length + 1
  const isLastStepOfBook = reveal.step === totalSteps - 1
  const isLastBook = reveal.book === reveal.books.length - 1

  const page = reveal.step === 0 ? null : book.pages[reveal.step - 1]
  const authorIdx = page === null ? book.owner : page.author
  const authorName = state.players.find((player) => player.idx === authorIdx)?.name ?? ''
  const verb = page === null ? 'Chose the word' : page.kind === 'strokes' ? 'Drew it' : 'Guessed'

  const bookLabel = isLastBook ? 'Finish game' : 'Next book'
  const hostName = state.players.find((player) => player.idx === state.host)?.name ?? ''

  const handleNext = (): void => {
    if (isLastStepOfBook && isLastBook) send({ type: 'finish_reveal' })
    else send({ type: 'reveal_next' })
  }

  return (
    <section className="screen">
      <div className="row between">
        <span style={{ fontFamily: 'var(--display)', fontWeight: 700, fontSize: 22 }}>{ownerName}&apos;s book</span>
        <span className="pill">
          Book {reveal.book + 1} of {reveal.books.length}
        </span>
      </div>

      <div className="row" style={{ gap: 12 }}>
        <span
          className="av"
          style={{ width: 44, height: 44, fontSize: 18, background: AVATAR_COLORS[authorIdx % AVATAR_COLORS.length] }}
        >
          {authorName[0]}
        </span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase' }}>
            {verb}
          </span>
          <span style={{ fontFamily: 'var(--display)', fontWeight: 700, fontSize: 24, lineHeight: 1.1 }}>
            {authorName}
          </span>
        </div>
      </div>

      <div className="page">
        {page?.skipped === true ? (
          <p className="hint" style={{ padding: '0 16px' }}>
            This page was left blank. {authorName} was skipped.
          </p>
        ) : page === null ? (
          <div className="note">
            <span className="w">{book.word}</span>
          </div>
        ) : page.kind === 'strokes' ? (
          <StrokeView strokes={page.strokes} label={`${authorName}'s drawing`} />
        ) : (
          <div className="note soft">
            <span className="w">{page.text}</span>
          </div>
        )}
      </div>

      <div className="row" style={{ justifyContent: 'center', gap: 12 }}>
        <span style={{ fontSize: 14, fontWeight: 600 }}>
          Page {reveal.step + 1} of {totalSteps}
        </span>
        <span className="dots" aria-hidden="true">
          {Array.from({ length: totalSteps }, (_, i) => (
            <i key={i} className={i <= reveal.step ? 'on' : ''} />
          ))}
        </span>
      </div>

      {isHost ? (
        <>
          <div className="btnrow">
            <button
              type="button"
              className="btn ghost"
              disabled={reveal.book === 0 && reveal.step === 0}
              onClick={() => send({ type: 'reveal_prev' })}
            >
              Back
            </button>
            {isLastStepOfBook ? (
              <button type="button" className="btn solid" onClick={handleNext}>
                {bookLabel}
              </button>
            ) : (
              <button type="button" className="btn" onClick={handleNext}>
                Next page
              </button>
            )}
          </div>
          <p className="hint">You are the host, so everyone follows your pace. Tap and every phone changes together.</p>
        </>
      ) : (
        <div className="follow">{hostName} is turning the pages. This screen follows along.</div>
      )}
    </section>
  )
}

export { Reveal }
export type { RevealProps }
