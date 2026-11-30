/**
 * Mirrors `backend/api/schemas.py` (outgoing message shapes) and
 * `backend/game_engine/views.py` (`view_for`, the `state` message's shape).
 * Keep this file in sync by hand when either changes.
 */

type Phase = 'lobby' | 'round' | 'reveal' | 'done'

interface PlayerView {
  idx: number
  name: string
  connected: boolean
  host: boolean
  submitted: boolean
}

interface StrokeOp {
  t: 'brush' | 'fill'
  c: string
  s?: number
  p: Array<[number, number]>
}

interface Strokes {
  v: 1
  w: number
  h: number
  ops: StrokeOp[]
}

interface PageView {
  kind: 'text' | 'strokes'
  author: number
  text: string | null
  strokes: Strokes | null
  skipped: boolean
}

interface RevealBookView {
  owner: number
  word: string
  pages: PageView[]
}

interface RevealView {
  book: number
  step: number
  books: RevealBookView[]
}

/** The personalised `state` message: always what this seat is allowed to see. */
interface GameState {
  phase: Phase
  code: string
  you: number
  host: number
  players: PlayerView[]
  round?: number
  round_count?: number
  submitted?: boolean
  previous?: PageView | null
  options?: string[]
  word?: string | null
  reveal?: RevealView
}

type IncomingMessage = ({ type: 'state' } & GameState) | { type: 'error'; message: string }

type OutgoingMessage =
  | { type: 'start' }
  | { type: 'shuffle_words' }
  | { type: 'pick_word'; text: string }
  | { type: 'submit_page'; kind: 'text'; text: string }
  | { type: 'submit_page'; kind: 'strokes'; strokes: Strokes }
  | { type: 'reveal_next' }
  | { type: 'reveal_prev' }
  | { type: 'finish_reveal' }
  | { type: 'skip_player'; player_id: number }
  | { type: 'shuffle_seats' }
  | { type: 'kick_player'; player_id: number }

export type {
  GameState,
  IncomingMessage,
  OutgoingMessage,
  PageView,
  Phase,
  PlayerView,
  RevealBookView,
  RevealView,
  StrokeOp,
  Strokes,
}
