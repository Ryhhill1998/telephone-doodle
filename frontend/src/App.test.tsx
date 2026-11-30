import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import App from './App'

afterEach(() => {
  window.history.pushState({}, '', '/')
})

describe('App', () => {
  it('shows the home screen at /', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Draw it. Pass it. Guess it.' })).toBeInTheDocument()
  })

  it('shows the room screen at /room/:code', () => {
    window.history.pushState({}, '', '/room/ABCD')

    render(<App />)

    expect(screen.getByText('Room ABCD')).toBeInTheDocument()
  })
})
