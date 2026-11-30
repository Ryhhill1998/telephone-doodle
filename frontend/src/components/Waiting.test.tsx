import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { GameState } from '../game/types'
import { Waiting } from './Waiting'

const baseState: GameState = {
  phase: 'round',
  code: 'KQFM',
  you: 0,
  host: 0,
  round: 1,
  round_count: 5,
  submitted: true,
  previous: null,
  players: [
    { idx: 0, name: 'Jo', connected: true, host: true, submitted: true },
    { idx: 1, name: 'Mia', connected: true, host: false, submitted: false },
    { idx: 2, name: 'Theo', connected: false, host: false, submitted: false },
  ],
}

describe('Waiting', () => {
  it('shows done, working and disconnected statuses', () => {
    render(<Waiting state={baseState} send={vi.fn()} />)

    expect(screen.getByText('Done (you)')).toBeInTheDocument()
    expect(screen.getByText('Drawing')).toBeInTheDocument()
    expect(screen.getByText('Disconnected')).toBeInTheDocument()
    expect(screen.getByText('1 of 3 finished')).toBeInTheDocument()
  })

  it('shows a Skip button only for the host, only on the disconnected player', async () => {
    const send = vi.fn()
    const user = userEvent.setup()
    render(<Waiting state={baseState} send={send} />)

    const skipButtons = screen.getAllByRole('button', { name: 'Skip' })
    expect(skipButtons).toHaveLength(1)

    await user.click(skipButtons[0])
    expect(send).toHaveBeenCalledWith({ type: 'skip_player', player_id: 2 })
  })

  it('never shows Skip to a non-host, showing "Offline" instead', () => {
    const state: GameState = { ...baseState, you: 1, host: 0 }
    render(<Waiting state={state} send={vi.fn()} />)

    expect(screen.queryByRole('button', { name: 'Skip' })).not.toBeInTheDocument()
    expect(screen.getByText('Offline')).toBeInTheDocument()
  })

  it('only shows the host hint to the host', () => {
    const { rerender } = render(<Waiting state={baseState} send={vi.fn()} />)
    expect(screen.getByText(/As host, you can skip/)).toBeInTheDocument()

    const nonHostState: GameState = { ...baseState, you: 1, host: 0 }
    rerender(<Waiting state={nonHostState} send={vi.fn()} />)
    expect(screen.queryByText(/As host, you can skip/)).not.toBeInTheDocument()
  })
})
