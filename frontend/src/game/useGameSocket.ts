import { useCallback, useEffect, useRef, useState } from 'react'

import { wsBaseUrl } from '../config'
import { clearSession, loadSession } from './session'
import type { GameState, IncomingMessage, OutgoingMessage } from './types'

/** `gone` and `removed` are terminal: the server will never accept this
 * session again, so the saved seat is cleared and there is no reconnect. */
type ConnectionStatus = 'connecting' | 'open' | 'reconnecting' | 'closed' | 'gone' | 'removed'

const BASE_DELAY_MS = 500
const MAX_DELAY_MS = 8_000

/** The server's "another instance won the version race, reconnect" code (see
 * docs/plan/03-architecture.md's "Postgres schema" section) -- reconnect
 * immediately rather than backing off, since the room is simply loading
 * fresh from the database. */
const CLOSE_VERSION_RACE = 1012
/** api/ws.py's close codes for a stale token and a room that no longer
 * exists -- both mean this seat is gone for good. */
const CLOSE_INVALID_TOKEN = 4401
const CLOSE_ROOM_NOT_FOUND = 4404
/** Also used for a bad `Origin`, but a legitimate client never sees that one
 * in practice, so in this app 4403 means the host kicked this player. */
const CLOSE_KICKED = 4403

const backoffDelay = (attempt: number): number => Math.min(BASE_DELAY_MS * 2 ** attempt, MAX_DELAY_MS)

interface UseGameSocket {
  state: GameState | null
  connection: ConnectionStatus
  send: (message: OutgoingMessage) => void
  retry: () => void
}

/**
 * Connects to `/ws/{code}` with the token saved for that room (see
 * `game/session.ts`), auto-reconnecting on drop: immediately after a 1012
 * close, with exponential backoff otherwise, and immediately whenever the
 * tab becomes visible again or the network comes back.
 *
 * `code` is assumed stable for the hook's mounted lifetime. A caller that
 * navigates between two rooms without unmounting should `key` its component
 * by `code` (React's documented way to reset state on an identity change)
 * rather than rely on this hook to reset itself.
 */
const useGameSocket = (code: string): UseGameSocket => {
  // Computed once at mount, not re-read every render: `code` is stable for
  // the hook's lifetime (see the doc comment above), and re-deriving this
  // from storage on every render would wrongly flip a just-set `gone` or
  // `removed` status back to `closed` the instant that status clears the
  // session itself.
  const [hasSession] = useState(() => {
    const existing = loadSession()
    return existing !== null && existing.code === code
  })

  const [state, setState] = useState<GameState | null>(null)
  const [connection, setConnection] = useState<ConnectionStatus>('connecting')

  const socketRef = useRef<WebSocket | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const attemptRef = useRef(0)
  const unmountedRef = useRef(false)
  // `connect` recurses (a close schedules another `connect`); a ref sidesteps
  // referencing the useCallback binding before it finishes initializing.
  const connectRef = useRef<() => void>(() => {})

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const connect = useCallback(() => {
    // The caller (the mount effect, a retry, or reconnectNow) only invokes
    // this once a matching session is known to exist; render already
    // reflects a missing session via `hasSession` below, so there is
    // nothing to update here if one has since vanished mid-retry.
    const current = loadSession()
    if (current === null || current.code !== code) return

    const socket = new WebSocket(`${wsBaseUrl}/ws/${code}?token=${current.token}`)
    socketRef.current = socket

    socket.onopen = () => {
      attemptRef.current = 0
      setConnection('open')
    }

    socket.onmessage = (event: MessageEvent<string>) => {
      const message = JSON.parse(event.data) as IncomingMessage
      if (message.type === 'state') {
        const { type: _type, ...gameState } = message
        setState(gameState)
      }
    }

    socket.onclose = (event: CloseEvent) => {
      socketRef.current = null
      if (unmountedRef.current) return

      if (event.code === CLOSE_KICKED) {
        clearSession()
        setConnection('removed')
        return
      }
      if (event.code === CLOSE_INVALID_TOKEN || event.code === CLOSE_ROOM_NOT_FOUND) {
        clearSession()
        setConnection('gone')
        return
      }

      setConnection('reconnecting')
      if (event.code === CLOSE_VERSION_RACE) {
        timerRef.current = setTimeout(() => connectRef.current(), 0)
      } else {
        const delay = backoffDelay(attemptRef.current)
        attemptRef.current += 1
        timerRef.current = setTimeout(() => connectRef.current(), delay)
      }
    }
  }, [code])

  useEffect(() => {
    connectRef.current = connect
  }, [connect])

  const reconnectNow = useCallback(() => {
    if (socketRef.current !== null && socketRef.current.readyState !== WebSocket.CLOSED) return
    clearTimer()
    attemptRef.current = 0
    setConnection('reconnecting')
    connect()
  }, [clearTimer, connect])

  useEffect(() => {
    unmountedRef.current = false
    if (!hasSession) return

    attemptRef.current = 0
    connect()

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') reconnectNow()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('online', reconnectNow)

    return () => {
      unmountedRef.current = true
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('online', reconnectNow)
      clearTimer()
      socketRef.current?.close()
      socketRef.current = null
    }
  }, [code, hasSession, connect, reconnectNow, clearTimer])

  const send = useCallback((message: OutgoingMessage) => {
    const socket = socketRef.current
    if (socket !== null && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message))
    }
  }, [])

  return { state, connection: hasSession ? connection : 'closed', send, retry: reconnectNow }
}

export { useGameSocket }
export type { ConnectionStatus, UseGameSocket }
