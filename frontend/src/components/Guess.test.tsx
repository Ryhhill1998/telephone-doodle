import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { draftKey, saveDraft } from '../game/drafts'
import type { GameState } from '../game/types'
import { installFakeCanvas } from '../test/fakeCanvasContext'
import { Guess } from './Guess'

const baseState: GameState = {
  phase: 'round',
  code: 'KQFM',
  you: 0,
  host: 0,
  players: [{ idx: 0, name: 'Jo', connected: true, host: true, submitted: false }],
  round: 1,
  round_count: 5,
  submitted: false,
  previous: {
    kind: 'strokes',
    author: 1,
    text: null,
    strokes: { v: 1, w: 800, h: 600, ops: [{ t: 'brush', c: '#1E2330', s: 4, p: [[0.1, 0.1]] }] },
    skipped: false,
  },
}

beforeEach(() => {
  localStorage.clear()
  installFakeCanvas()
})

describe('Guess', () => {
  it('shows the previous drawing and disables Done until something is typed', () => {
    render(<Guess state={baseState} send={vi.fn()} />)

    expect(screen.getByLabelText('Previous drawing')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Done' })).toBeDisabled()
  })

  it('shows a "left blank" message instead of a drawing when the previous page was skipped', () => {
    const state: GameState = {
      ...baseState,
      previous: { kind: 'strokes', author: 1, text: null, strokes: null, skipped: true },
    }
    render(<Guess state={state} send={vi.fn()} />)

    expect(screen.getByText(/left blank/)).toBeInTheDocument()
    expect(screen.queryByLabelText('Previous drawing')).not.toBeInTheDocument()
  })

  it('sends the trimmed guess on Done and clears the draft', async () => {
    const send = vi.fn()
    const user = userEvent.setup()
    const key = draftKey('guess', baseState.code, baseState.round ?? 0, baseState.you)
    render(<Guess state={baseState} send={send} />)

    await user.type(screen.getByLabelText('Your guess'), '  a duck on a surfboard  ')
    await user.click(screen.getByRole('button', { name: 'Done' }))

    expect(send).toHaveBeenCalledWith({ type: 'submit_page', kind: 'text', text: 'a duck on a surfboard' })
    expect(localStorage.getItem(key)).toBeNull()
  })

  it('saves a draft as the guess is typed', async () => {
    const user = userEvent.setup()
    const key = draftKey('guess', baseState.code, baseState.round ?? 0, baseState.you)
    render(<Guess state={baseState} send={vi.fn()} />)

    await user.type(screen.getByLabelText('Your guess'), 'a duck')

    expect(localStorage.getItem(key)).not.toBeNull()
  })

  it('restores a draft guess from localStorage on mount', () => {
    const key = draftKey('guess', baseState.code, baseState.round ?? 0, baseState.you)
    saveDraft(key, 'a half-typed guess')

    render(<Guess state={baseState} send={vi.fn()} />)

    expect(screen.getByLabelText('Your guess')).toHaveValue('a half-typed guess')
  })
})
