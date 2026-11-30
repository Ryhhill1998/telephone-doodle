import { useState } from 'react'
import { useNavigate } from 'react-router'

import { ArrowIcon, LogoMark, WarningIcon } from '../components/icons'
import { createRoom, joinRoom } from '../game/api'
import type { ApiErrorKind } from '../game/api'
import { loadSession, saveSession } from '../game/session'

type HomeError = 'name' | 'code' | ApiErrorKind

const MAX_NAME_LENGTH = 20
const ROOM_CODE_LENGTH = 4

const errorMessage = (error: HomeError): string => {
  switch (error) {
    case 'name':
      return 'Enter your name so the others know who you are.'
    case 'code':
      return 'Enter the 4 letters.'
    case 'rate_limited':
      return 'Too many tries. Wait a minute, then try again.'
    case 'room_not_found':
      return "We couldn't find that room. Check the code and try again."
    case 'server_full':
      return 'The server is full right now. Try again in a moment.'
    case 'invalid':
      return 'Something went wrong. Try again.'
  }
}

/** Copied from `frontend/design/prototype.html`'s `SVG_PENGUIN`, used only as
 * the marketing illustration in the home screen's chain. */
const ChainDrawingSample = () => (
  <svg
    width="100%"
    height="100%"
    viewBox="0 0 800 600"
    aria-hidden="true"
    role="img"
    aria-label="Drawing of a penguin standing on a skateboard"
  >
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="400" cy="270" rx="120" ry="160" stroke="#1E2330" strokeWidth="10" />
      <path d="M330 300 Q400 470 470 300" stroke="#2B59C3" strokeWidth="10" />
      <path d="M372 215 L400 255 L428 215 Z" stroke="#F08A24" strokeWidth="10" fill="#F08A24" />
      <circle cx="365" cy="185" r="8" fill="#1E2330" stroke="#1E2330" strokeWidth="4" />
      <circle cx="435" cy="185" r="8" fill="#1E2330" stroke="#1E2330" strokeWidth="4" />
      <path d="M285 270 Q220 340 250 400" stroke="#1E2330" strokeWidth="10" />
      <path d="M515 270 Q580 340 550 400" stroke="#1E2330" strokeWidth="10" />
      <path d="M150 470 L650 470" stroke="#7A4FC9" strokeWidth="16" />
      <circle cx="240" cy="515" r="24" stroke="#1E2330" strokeWidth="10" />
      <circle cx="560" cy="515" r="24" stroke="#1E2330" strokeWidth="10" />
    </g>
  </svg>
)

const Home = () => {
  const navigate = useNavigate()
  const [session] = useState(() => loadSession())

  const [name, setName] = useState('')
  const [joining, setJoining] = useState(false)
  const [code, setCode] = useState('')
  const [error, setError] = useState<HomeError | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleRejoin = () => {
    if (session !== null) navigate(`/room/${session.code}`)
  }

  const handleCreate = async () => {
    if (name.trim() === '') {
      setError('name')
      return
    }

    setError(null)
    setSubmitting(true)
    const result = await createRoom(name.trim())
    setSubmitting(false)

    if (!result.ok) {
      setError(result.error)
      return
    }
    saveSession({ code: result.data.code, token: result.data.token })
    navigate(`/room/${result.data.code}`)
  }

  const handleJoin = async () => {
    if (name.trim() === '') {
      setError('name')
      return
    }
    if (code.trim().length !== ROOM_CODE_LENGTH) {
      setError('code')
      return
    }

    setError(null)
    setSubmitting(true)
    const roomCode = code.trim().toUpperCase()
    const result = await joinRoom(roomCode, name.trim())
    setSubmitting(false)

    if (!result.ok) {
      setError(result.error)
      return
    }
    saveSession({ code: roomCode, token: result.data.token })
    navigate(`/room/${roomCode}`)
  }

  const nameInvalid = error === 'name'
  const codeInvalid = error === 'code'
  const generalMessage = error !== null && error !== 'name' && error !== 'code' ? errorMessage(error) : null

  return (
    <section className="screen" style={{ paddingTop: 32, gap: 24 }}>
      <div className="logo">
        <LogoMark />
        Telephone Doodle
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h1 className="h1 big">Draw it. Pass it. Guess it.</h1>
        <p className="sub">Pass the booklet around the family, one drawing and one guess at a time.</p>
      </div>

      <div className="chain">
        <div className="c y">Penguin on a skateboard</div>
        <ArrowIcon />
        <div className="c d">
          <ChainDrawingSample />
        </div>
        <ArrowIcon />
        <div className="c t">A bird surfing?</div>
      </div>

      {session !== null && (
        <div className="card pad" style={{ background: 'var(--yellow-soft)', borderColor: 'var(--yellow)' }}>
          <p style={{ color: 'var(--on-note)', fontWeight: 600 }}>You are still in room {session.code}.</p>
          <button type="button" className="btn solid" onClick={handleRejoin}>
            Rejoin room {session.code}
          </button>
        </div>
      )}

      <div className="card pad">
        <div className="field">
          <label className="label" htmlFor="name">
            Your name
          </label>
          <input
            id="name"
            className="inp"
            maxLength={MAX_NAME_LENGTH}
            placeholder="e.g. Jo"
            autoComplete="off"
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-invalid={nameInvalid}
            aria-describedby={nameInvalid ? 'name-err' : undefined}
          />
          {nameInvalid && (
            <p className="err" id="name-err" role="alert">
              <WarningIcon />
              {errorMessage('name')}
            </p>
          )}
        </div>

        <button type="button" className="btn" disabled={submitting} onClick={() => void handleCreate()}>
          Create a room
        </button>
        <button
          type="button"
          className="linkbtn"
          aria-expanded={joining}
          onClick={() => setJoining((previous) => !previous)}
        >
          {joining ? 'Cancel' : 'Have a code? Join a room'}
        </button>

        {joining && (
          <div className="row" style={{ alignItems: 'flex-start', gap: 10 }}>
            <div className="field" style={{ flex: 1 }}>
              <label className="label" htmlFor="code">
                Room code
              </label>
              <input
                id="code"
                className="inp codein"
                maxLength={ROOM_CODE_LENGTH}
                placeholder="KQFM"
                autoComplete="off"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                aria-invalid={codeInvalid}
                aria-describedby={codeInvalid ? 'code-err' : undefined}
              />
              {codeInvalid && (
                <p className="err" id="code-err" role="alert">
                  <WarningIcon />
                  {errorMessage('code')}
                </p>
              )}
            </div>
            <button
              type="button"
              className="btn solid"
              style={{ width: 'auto', padding: '0 24px', marginTop: 25 }}
              disabled={submitting}
              onClick={() => void handleJoin()}
            >
              Join
            </button>
          </div>
        )}

        {generalMessage !== null && (
          <p className="err" role="alert">
            <WarningIcon />
            {generalMessage}
          </p>
        )}
      </div>

      <div className="spacer" />
      <p className="hint" style={{ fontSize: 14 }}>
        3 to 10 players. Best on a phone or tablet.
      </p>
    </section>
  )
}

export default Home
