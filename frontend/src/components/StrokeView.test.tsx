import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Strokes } from '../game/types'
import { installFakeCanvas } from '../test/fakeCanvasContext'
import { StrokeView } from './StrokeView'

const STROKES: Strokes = {
  v: 1,
  w: 800,
  h: 600,
  ops: [{ t: 'brush', c: '#1E2330', s: 4, p: [[0.1, 0.1], [0.2, 0.2]] }],
}

beforeEach(() => {
  installFakeCanvas()
})

describe('StrokeView', () => {
  it('renders a labelled canvas for a drawing', () => {
    render(<StrokeView strokes={STROKES} label="Jo's drawing" />)
    expect(screen.getByLabelText("Jo's drawing")).toBeInTheDocument()
  })

  it('renders without a drawing', () => {
    render(<StrokeView strokes={null} />)
    expect(screen.getByLabelText('Drawing')).toBeInTheDocument()
  })

  it('repaints when given a different strokes object, not on an unrelated re-render', () => {
    const getContextSpy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
    const { rerender } = render(<StrokeView strokes={STROKES} />)
    const callsAfterFirstRender = getContextSpy.mock.calls.length

    // Same reference, different label prop: no repaint of the offscreen bitmap.
    rerender(<StrokeView strokes={STROKES} label="Still the same drawing" />)
    expect(getContextSpy.mock.calls.length).toBe(callsAfterFirstRender)

    // A genuinely new strokes object: repaints.
    const otherStrokes: Strokes = { ...STROKES, ops: [] }
    rerender(<StrokeView strokes={otherStrokes} />)
    expect(getContextSpy.mock.calls.length).toBeGreaterThan(callsAfterFirstRender)
  })
})
