import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

import type { GameState, OutgoingMessage } from '../game/types'
import Lobby from './Lobby'

const renderLobby = (state: GameState, send: (message: OutgoingMessage) => void) =>
  render(
    <MemoryRouter>
      <Lobby state={state} send={send} />
    </MemoryRouter>,
  )

const baseState: GameState = {
  phase: 'lobby',
  code: 'KQFM',
  you: 0,
  host: 0,
  players: [
    { idx: 0, name: 'Jo', connected: true, host: true, submitted: false },
    { idx: 1, name: 'Mia', connected: true, host: false, submitted: false },
  ],
}

describe('Lobby', () => {
  it('shows host-only controls for the host, and disables Start under 3 players', () => {
    renderLobby(baseState, vi.fn())

    expect(screen.getByRole('button', { name: 'Shuffle order' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove Mia' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Start game' })).toBeDisabled()
    expect(screen.getByText('You need at least 3 players.')).toBeInTheDocument()
  })

  it('enables Start at 3 or more players', () => {
    const state: GameState = {
      ...baseState,
      players: [...baseState.players, { idx: 2, name: 'Sam', connected: true, host: false, submitted: false }],
    }
    renderLobby(state, vi.fn())

    expect(screen.getByRole('button', { name: 'Start game' })).toBeEnabled()
  })

  it('sends start when the host clicks Start game', async () => {
    const state: GameState = {
      ...baseState,
      players: [...baseState.players, { idx: 2, name: 'Sam', connected: true, host: false, submitted: false }],
    }
    const send = vi.fn()
    const user = userEvent.setup()
    renderLobby(state, send)

    await user.click(screen.getByRole('button', { name: 'Start game' }))

    expect(send).toHaveBeenCalledWith({ type: 'start' })
  })

  it('sends shuffle_seats when the host clicks Shuffle order', async () => {
    const send = vi.fn()
    const user = userEvent.setup()
    renderLobby(baseState, send)

    await user.click(screen.getByRole('button', { name: 'Shuffle order' }))

    expect(send).toHaveBeenCalledWith({ type: 'shuffle_seats' })
  })

  it('sends kick_player with the right seat when the host removes someone', async () => {
    const send = vi.fn()
    const user = userEvent.setup()
    renderLobby(baseState, send)

    await user.click(screen.getByRole('button', { name: 'Remove Mia' }))

    expect(send).toHaveBeenCalledWith({ type: 'kick_player', player_id: 1 })
  })

  it('hides host-only controls and shows "waiting for the host" for a non-host player', () => {
    const state: GameState = { ...baseState, you: 1 }
    renderLobby(state, vi.fn())

    expect(screen.queryByRole('button', { name: 'Shuffle order' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Remove Mia' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Start game' })).not.toBeInTheDocument()
    expect(screen.getByText('Waiting for Jo to start the game.')).toBeInTheDocument()
  })

  it('never shows a remove button for the host', () => {
    renderLobby(baseState, vi.fn())

    expect(screen.queryByRole('button', { name: 'Remove Jo' })).not.toBeInTheDocument()
  })
})
