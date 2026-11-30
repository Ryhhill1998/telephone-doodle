import type { GameState } from './types'

type Screen = 'lobby' | 'word' | 'draw' | 'guess' | 'waiting' | 'reveal' | 'done'

/**
 * Maps a `state` snapshot to the screen this seat should see.
 *
 * `options`/`word` are both present for the whole of round 0 -- picking a
 * word does not clear `options` (`WordBank.pick` only empties what is held,
 * it does not delete the key), so the Word-vs-Draw split has to key off
 * `word` being `null`, not off `options`. For round >= 1 the split is pure
 * parity: odd rounds guess (the previous page is a drawing), even rounds
 * draw (the previous page is a guess) -- see game_engine/views.py's
 * `_round_view` and the product spec's round-passing rule.
 */
const screenFor = (state: GameState): Screen => {
  if (state.phase === 'lobby') return 'lobby'
  if (state.phase === 'reveal') return 'reveal'
  if (state.phase === 'done') return 'done'

  if (state.submitted) return 'waiting'
  if (state.round === 0 && (state.word === null || state.word === undefined)) return 'word'
  return (state.round ?? 0) % 2 === 1 ? 'guess' : 'draw'
}

export { screenFor }
export type { Screen }
