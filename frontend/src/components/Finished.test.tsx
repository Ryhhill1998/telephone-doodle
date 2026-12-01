import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { loadSession, saveSession } from '../game/session'
import type { GameState } from '../game/types'
import { Finished } from './Finished'

const baseState: GameState = {
  phase: 'done',
  code: 'KQFM',
  you: 0,
  host: 0,
  players: [
    { idx: 0, name: 'Jo', connected: true, host: true, submitted: true },
    { idx: 1, name: 'Mia', connected: true, host: false, submitted: true },
  ],
  reveal: {
    book: 1,
    step: 1,
    books: [
      { owner: 0, word: 'Cat', pages: [{ kind: 'strokes', author: 0, text: null, strokes: null, skipped: false }] },
      { owner: 1, word: 'Dog', pages: [{ kind: 'strokes', author: 1, text: null, strokes: null, skipped: false }] },
    ],
  },
}

const jsonResponse = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const renderFinished = (state: GameState) =>
  render(
    <MemoryRouter initialEntries={['/room/KQFM']}>
      <Routes>
        <Route path="/room/KQFM" element={<Finished state={state} />} />
        <Route path="/room/:code" element={<p>New room page</p>} />
      </Routes>
    </MemoryRouter>,
  )

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('fetch', vi.fn())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Finished', () => {
  it('shows a tile for every player', () => {
    renderFinished(baseState)

    expect(screen.getByText("That's a wrap!")).toBeInTheDocument()
    expect(screen.getByText('Jo')).toBeInTheDocument()
    expect(screen.getByText('Mia')).toBeInTheDocument()
  })

  it('Play again creates a new room and navigates to it', async () => {
    saveSession({ code: 'KQFM', token: 'old-tok' })
    vi.mocked(fetch).mockResolvedValue(jsonResponse(200, { code: 'ZZZZ', token: 'tok-2', player_id: 0 }))
    const user = userEvent.setup()
    renderFinished(baseState)

    await user.click(screen.getByRole('button', { name: 'Play again' }))

    await waitFor(() => expect(screen.getByText('New room page')).toBeInTheDocument())
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/api/rooms'), expect.objectContaining({ body: JSON.stringify({ name: 'Jo' }) }))
    expect(loadSession()).toEqual({ code: 'ZZZZ', token: 'tok-2' })
  })
})
