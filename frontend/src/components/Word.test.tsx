import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { GameState } from '../game/types'
import { Word } from './Word'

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
  word: null,
  options: ['Penguin on a skateboard', 'Birthday cake', 'Haunted house'],
}

describe('Word', () => {
  it('renders the three dealt options, the first selected by default', () => {
    render(<Word state={baseState} send={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Penguin on a skateboard' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Birthday cake' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('selects whichever card is clicked', async () => {
    const user = userEvent.setup()
    render(<Word state={baseState} send={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Birthday cake' }))

    expect(screen.getByRole('button', { name: 'Birthday cake' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Penguin on a skateboard' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('sends pick_word with the selected card on Draw it', async () => {
    const send = vi.fn()
    const user = userEvent.setup()
    render(<Word state={baseState} send={send} />)

    await user.click(screen.getByRole('button', { name: 'Haunted house' }))
    await user.click(screen.getByRole('button', { name: 'Draw it' }))

    expect(send).toHaveBeenCalledWith({ type: 'pick_word', text: 'Haunted house' })
  })

  it('sends the typed word instead of a card once something is typed', async () => {
    const send = vi.fn()
    const user = userEvent.setup()
    render(<Word state={baseState} send={send} />)

    await user.type(screen.getByLabelText('Or type your own'), 'A very sleepy octopus')
    await user.click(screen.getByRole('button', { name: 'Draw it' }))

    expect(send).toHaveBeenCalledWith({ type: 'pick_word', text: 'A very sleepy octopus' })
  })

  it('sends shuffle_words when Shuffle words is clicked', async () => {
    const send = vi.fn()
    const user = userEvent.setup()
    render(<Word state={baseState} send={send} />)

    await user.click(screen.getByRole('button', { name: 'Shuffle words' }))

    expect(send).toHaveBeenCalledWith({ type: 'shuffle_words' })
  })

  it('resets the selection to the first card when the server deals new options', () => {
    const { rerender } = render(<Word state={baseState} send={vi.fn()} />)

    const shuffled: GameState = { ...baseState, options: ['Dancing robot', 'Pirate ship', 'Giant sandwich'] }
    rerender(<Word state={shuffled} send={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Dancing robot' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('does not reset the selection on an unrelated re-render with the same options', async () => {
    const user = userEvent.setup()
    const { rerender } = render(<Word state={baseState} send={vi.fn()} />)
    await user.click(screen.getByRole('button', { name: 'Birthday cake' }))

    const unrelatedUpdate: GameState = {
      ...baseState,
      players: [...baseState.players, { idx: 1, name: 'Mia', connected: true, host: false, submitted: false }],
    }
    rerender(<Word state={unrelatedUpdate} send={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Birthday cake' })).toHaveAttribute('aria-pressed', 'true')
  })
})
