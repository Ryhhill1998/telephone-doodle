import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { draftKey, saveDraft } from '../game/drafts'
import type { GameState } from '../game/types'
import { installFakeCanvas } from '../test/fakeCanvasContext'
import { Draw } from './Draw'

const baseState: GameState = {
  phase: 'round',
  code: 'KQFM',
  you: 0,
  host: 0,
  players: [{ idx: 0, name: 'Jo', connected: true, host: true, submitted: false }],
  round: 0,
  round_count: 5,
  submitted: false,
  previous: null,
  word: 'Penguin on a skateboard',
}

const drawAStroke = (): void => {
  const canvas = screen.getByLabelText('Drawing canvas')
  fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 40, clientY: 30 })
  fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 80, clientY: 60 })
  fireEvent.pointerUp(canvas, { pointerId: 1, clientX: 80, clientY: 60 })
}

beforeEach(() => {
  localStorage.clear()
  installFakeCanvas({ width: 400, height: 300 })
})

describe('Draw', () => {
  it('shows the picked word as the prompt in round 0', () => {
    render(<Draw state={baseState} send={vi.fn()} />)
    expect(screen.getByText('Penguin on a skateboard')).toBeInTheDocument()
  })

  it('shows the previous guess as the prompt in a later drawing round', () => {
    const state: GameState = {
      ...baseState,
      round: 2,
      word: undefined,
      previous: { kind: 'text', author: 1, text: 'A bird on a surfboard', strokes: null, skipped: false },
    }
    render(<Draw state={state} send={vi.fn()} />)
    expect(screen.getByText('A bird on a surfboard')).toBeInTheDocument()
  })

  it('shows the "skipped" variant when the previous player was skipped', () => {
    const state: GameState = {
      ...baseState,
      round: 2,
      word: undefined,
      previous: { kind: 'text', author: 1, text: null, strokes: null, skipped: true },
    }
    render(<Draw state={state} send={vi.fn()} />)
    expect(screen.getByText(/last player was skipped/)).toBeInTheDocument()
  })

  it('sends submit_page with the drawn strokes on Done, and clears the draft', () => {
    const send = vi.fn()
    const key = draftKey('draw', baseState.code, baseState.round ?? 0, baseState.you)
    render(<Draw state={baseState} send={send} />)

    drawAStroke()
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))

    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'submit_page', kind: 'strokes', strokes: expect.objectContaining({ v: 1 }) }),
    )
    const sent = send.mock.calls[0][0] as { strokes: { ops: unknown[] } }
    expect(sent.strokes.ops).toHaveLength(1)
    expect(localStorage.getItem(key)).toBeNull()
  })

  it('saves a draft to localStorage as the drawing changes', () => {
    const key = draftKey('draw', baseState.code, baseState.round ?? 0, baseState.you)
    render(<Draw state={baseState} send={vi.fn()} />)

    drawAStroke()

    expect(localStorage.getItem(key)).not.toBeNull()
  })

  it('restores a draft drawing from localStorage on mount', () => {
    const key = draftKey('draw', baseState.code, baseState.round ?? 0, baseState.you)
    saveDraft(key, {
      v: 1,
      w: 800,
      h: 600,
      ops: [{ t: 'brush', c: '#1E2330', s: 4, p: [[0.1, 0.1], [0.2, 0.2]] }],
    })

    render(<Draw state={baseState} send={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Undo' })).not.toBeDisabled()
  })
})
