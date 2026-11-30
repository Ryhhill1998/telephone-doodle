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

  it('routes /room/:code to the room screen', () => {
    window.history.pushState({}, '', '/room/ABCD')

    render(<App />)

    expect(screen.queryByRole('heading', { name: 'Draw it. Pass it. Guess it.' })).not.toBeInTheDocument()
  })
})
