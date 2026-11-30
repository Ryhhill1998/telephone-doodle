import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { loadSession } from '../game/session'
import Home from './Home'

const renderHome = () =>
  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/room/:code" element={<p>Room page</p>} />
      </Routes>
    </MemoryRouter>,
  )

const jsonResponse = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('fetch', vi.fn())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Home', () => {
  it('shows an error and does not call the API when creating without a name', async () => {
    const user = userEvent.setup()
    renderHome()

    await user.click(screen.getByRole('button', { name: 'Create a room' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Enter your name')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('creates a room, saves the session and navigates to it', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse(200, { code: 'ABCD', token: 'tok-1', player_id: 0 }))
    const user = userEvent.setup()
    renderHome()

    await user.type(screen.getByLabelText('Your name'), 'Jo')
    await user.click(screen.getByRole('button', { name: 'Create a room' }))

    await waitFor(() => expect(screen.getByText('Room page')).toBeInTheDocument())
    expect(loadSession()).toEqual({ code: 'ABCD', token: 'tok-1' })
  })

  it('shows a friendly message when create is rate limited', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse(429, { detail: 'too many requests' }))
    const user = userEvent.setup()
    renderHome()

    await user.type(screen.getByLabelText('Your name'), 'Jo')
    await user.click(screen.getByRole('button', { name: 'Create a room' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many tries')
  })

  it('reveals the join form, validates the code and joins successfully', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse(200, { token: 'tok-2', player_id: 1 }))
    const user = userEvent.setup()
    renderHome()

    await user.type(screen.getByLabelText('Your name'), 'Mia')
    await user.click(screen.getByRole('button', { name: 'Have a code? Join a room' }))
    await user.click(screen.getByRole('button', { name: 'Join' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Enter the 4 letters')

    await user.type(screen.getByLabelText('Room code'), 'kqfm')
    await user.click(screen.getByRole('button', { name: 'Join' }))

    await waitFor(() => expect(screen.getByText('Room page')).toBeInTheDocument())
    expect(loadSession()).toEqual({ code: 'KQFM', token: 'tok-2' })
  })

  it('shows a room-not-found message for an unknown code', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse(404, { detail: 'no such room' }))
    const user = userEvent.setup()
    renderHome()

    await user.type(screen.getByLabelText('Your name'), 'Mia')
    await user.click(screen.getByRole('button', { name: 'Have a code? Join a room' }))
    await user.type(screen.getByLabelText('Room code'), 'ZZZZ')
    await user.click(screen.getByRole('button', { name: 'Join' }))

    expect(await screen.findByRole('alert')).toHaveTextContent("couldn't find that room")
  })

  it('offers to rejoin a saved seat, and navigates there without calling the API', async () => {
    localStorage.setItem('td:seat', JSON.stringify({ code: 'WXYZ', token: 'tok-3' }))
    const user = userEvent.setup()
    renderHome()

    await user.click(screen.getByRole('button', { name: 'Rejoin room WXYZ' }))

    await waitFor(() => expect(screen.getByText('Room page')).toBeInTheDocument())
    expect(fetch).not.toHaveBeenCalled()
  })

  it('does not show a rejoin prompt without a saved seat', () => {
    renderHome()

    expect(screen.queryByText(/still in room/)).not.toBeInTheDocument()
  })
})
