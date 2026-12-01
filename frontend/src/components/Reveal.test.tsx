import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { GameState } from '../game/types'
import { installFakeCanvas } from '../test/fakeCanvasContext'
import { Reveal } from './Reveal'

const STROKES = { v: 1 as const, w: 800, h: 600, ops: [] }

const baseState: GameState = {
  phase: 'reveal',
  code: 'KQFM',
  you: 0,
  host: 0,
  players: [
    { idx: 0, name: 'Jo', connected: true, host: true, submitted: true },
    { idx: 1, name: 'Mia', connected: true, host: false, submitted: true },
  ],
  reveal: {
    book: 0,
    step: 0,
    books: [
      {
        owner: 0,
        word: 'Cat',
        pages: [
          { kind: 'strokes', author: 0, text: null, strokes: STROKES, skipped: false },
          { kind: 'text', author: 1, text: 'A cat', strokes: null, skipped: false },
        ],
      },
      {
        owner: 1,
        word: 'Dog',
        pages: [{ kind: 'strokes', author: 1, text: null, strokes: STROKES, skipped: false }],
      },
    ],
  },
}

beforeEach(() => {
  installFakeCanvas()
})

describe('Reveal, host', () => {
  it('shows the word card on step 0 with Back disabled', () => {
    render(<Reveal state={baseState} send={vi.fn()} />)

    expect(screen.getByText('Cat')).toBeInTheDocument()
    expect(screen.getByText('Chose the word')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next page' })).toBeInTheDocument()
  })

  it('sends reveal_next for Next page', async () => {
    const send = vi.fn()
    const user = userEvent.setup()
    render(<Reveal state={baseState} send={send} />)

    await user.click(screen.getByRole('button', { name: 'Next page' }))
    expect(send).toHaveBeenCalledWith({ type: 'reveal_next' })
  })

  it('shows "Next book" on the last page of a non-final book and sends reveal_next', async () => {
    const state: GameState = { ...baseState, reveal: { ...baseState.reveal!, step: 2 } }
    const send = vi.fn()
    const user = userEvent.setup()
    render(<Reveal state={state} send={send} />)

    const button = screen.getByRole('button', { name: 'Next book' })
    await user.click(button)
    expect(send).toHaveBeenCalledWith({ type: 'reveal_next' })
  })

  it('shows "Finish game" on the last step of the last book and sends finish_reveal', async () => {
    const state: GameState = { ...baseState, reveal: { ...baseState.reveal!, book: 1, step: 1 } }
    const send = vi.fn()
    const user = userEvent.setup()
    render(<Reveal state={state} send={send} />)

    const button = screen.getByRole('button', { name: 'Finish game' })
    await user.click(button)
    expect(send).toHaveBeenCalledWith({ type: 'finish_reveal' })
  })

  it('Back is enabled past the first step and sends reveal_prev', async () => {
    const state: GameState = { ...baseState, reveal: { ...baseState.reveal!, step: 1 } }
    const send = vi.fn()
    const user = userEvent.setup()
    render(<Reveal state={state} send={send} />)

    const back = screen.getByRole('button', { name: 'Back' })
    expect(back).not.toBeDisabled()
    await user.click(back)
    expect(send).toHaveBeenCalledWith({ type: 'reveal_prev' })
  })

  it('arrow keys send reveal_prev/reveal_next, and finish_reveal at the very end', () => {
    const send = vi.fn()
    const state: GameState = { ...baseState, reveal: { ...baseState.reveal!, step: 1 } }
    const { rerender } = render(<Reveal state={state} send={send} />)

    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(send).toHaveBeenLastCalledWith({ type: 'reveal_prev' })

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(send).toHaveBeenLastCalledWith({ type: 'reveal_next' })

    const lastState: GameState = { ...baseState, reveal: { ...baseState.reveal!, book: 1, step: 1 } }
    rerender(<Reveal state={lastState} send={send} />)
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(send).toHaveBeenLastCalledWith({ type: 'finish_reveal' })
  })
})

describe('Reveal, non-host', () => {
  const nonHostState: GameState = { ...baseState, you: 1 }

  it('shows no buttons and names the host in the follow message', () => {
    render(<Reveal state={nonHostState} send={vi.fn()} />)

    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Next page' })).not.toBeInTheDocument()
    expect(screen.getByText('Jo is turning the pages. This screen follows along.')).toBeInTheDocument()
  })

  it('ignores arrow keys', () => {
    const send = vi.fn()
    render(<Reveal state={nonHostState} send={send} />)

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(send).not.toHaveBeenCalled()
  })
})

describe('Reveal, page content', () => {
  it('renders a drawing page', () => {
    const state: GameState = { ...baseState, reveal: { ...baseState.reveal!, step: 1 } }
    render(<Reveal state={state} send={vi.fn()} />)

    expect(screen.getByLabelText("Jo's drawing")).toBeInTheDocument()
    expect(screen.getByText('Drew it')).toBeInTheDocument()
  })

  it('renders a guess page', () => {
    const state: GameState = { ...baseState, reveal: { ...baseState.reveal!, step: 2 } }
    render(<Reveal state={state} send={vi.fn()} />)

    expect(screen.getByText('A cat')).toBeInTheDocument()
    expect(screen.getByText('Guessed')).toBeInTheDocument()
  })

  it('renders a skipped page as left blank', () => {
    const state: GameState = {
      ...baseState,
      reveal: {
        book: 0,
        step: 1,
        books: [
          {
            owner: 0,
            word: 'Cat',
            pages: [{ kind: 'strokes', author: 0, text: null, strokes: null, skipped: true }],
          },
        ],
      },
    }
    render(<Reveal state={state} send={vi.fn()} />)

    expect(screen.getByText('This page was left blank. Jo was skipped.')).toBeInTheDocument()
  })
})
