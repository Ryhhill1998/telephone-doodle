import { describe, expect, it } from 'vitest'
import { screenFor } from './screen'
import type { GameState } from './types'

const baseState = (overrides: Partial<GameState>): GameState => ({
  phase: 'round',
  code: 'ABCD',
  you: 0,
  host: 0,
  players: [],
  ...overrides,
})

describe('screenFor', () => {
  it('maps lobby, reveal and done phases directly', () => {
    expect(screenFor(baseState({ phase: 'lobby' }))).toBe('lobby')
    expect(screenFor(baseState({ phase: 'reveal' }))).toBe('reveal')
    expect(screenFor(baseState({ phase: 'done' }))).toBe('done')
  })

  it('shows the word screen in round 0 before a word is picked', () => {
    expect(screenFor(baseState({ round: 0, submitted: false, word: null, options: ['a', 'b', 'c'] }))).toBe('word')
  })

  it('shows the draw screen in round 0 once a word is picked, even though options stays populated', () => {
    expect(screenFor(baseState({ round: 0, submitted: false, word: 'Penguin', options: ['a', 'b', 'c'] }))).toBe(
      'draw',
    )
  })

  it('draws on even rounds >= 2 and guesses on odd rounds', () => {
    expect(screenFor(baseState({ round: 2, submitted: false }))).toBe('draw')
    expect(screenFor(baseState({ round: 4, submitted: false }))).toBe('draw')
    expect(screenFor(baseState({ round: 1, submitted: false }))).toBe('guess')
    expect(screenFor(baseState({ round: 3, submitted: false }))).toBe('guess')
  })

  it('shows waiting once this seat has submitted, regardless of round or word state', () => {
    expect(screenFor(baseState({ round: 0, submitted: true, word: null }))).toBe('waiting')
    expect(screenFor(baseState({ round: 0, submitted: true, word: 'Penguin' }))).toBe('waiting')
    expect(screenFor(baseState({ round: 1, submitted: true }))).toBe('waiting')
    expect(screenFor(baseState({ round: 2, submitted: true }))).toBe('waiting')
  })
})
