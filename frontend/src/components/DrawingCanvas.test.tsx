import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { installFakeCanvas } from '../test/fakeCanvasContext'
import { DrawingCanvas } from './DrawingCanvas'

const draw = (canvas: HTMLElement, points: Array<[number, number]>): void => {
  const [[downX, downY], ...rest] = points
  fireEvent.pointerDown(canvas, { pointerId: 1, clientX: downX, clientY: downY })
  rest.forEach(([x, y]) => fireEvent.pointerMove(canvas, { pointerId: 1, clientX: x, clientY: y }))
  fireEvent.pointerUp(canvas, { pointerId: 1, clientX: rest.at(-1)?.[0] ?? downX, clientY: rest.at(-1)?.[1] ?? downY })
}

beforeEach(() => {
  installFakeCanvas({ width: 400, height: 300 })
})

describe('DrawingCanvas', () => {
  it('produces a brush op with the default colour and size for a pointer drag', () => {
    const onChange = vi.fn()
    render(<DrawingCanvas onChange={onChange} />)
    const canvas = screen.getByLabelText('Drawing canvas')

    draw(canvas, [
      [40, 30],
      [80, 60],
    ])

    const strokes = onChange.mock.calls.at(-1)?.[0]
    expect(strokes.ops).toEqual([
      { t: 'brush', c: '#1E2330', s: 10, p: [[0.1, 0.1], [0.2, 0.2]] },
    ])
  })

  it('uses the selected palette colour for the next stroke', () => {
    const onChange = vi.fn()
    render(<DrawingCanvas onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Red' }))

    draw(screen.getByLabelText('Drawing canvas'), [
      [40, 30],
      [80, 60],
    ])

    expect(onChange.mock.calls.at(-1)?.[0].ops[0].c).toBe('#C8381F')
  })

  it('draws white when the eraser is selected', () => {
    const onChange = vi.fn()
    render(<DrawingCanvas onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Eraser' }))

    draw(screen.getByLabelText('Drawing canvas'), [
      [40, 30],
      [80, 60],
    ])

    expect(onChange.mock.calls.at(-1)?.[0].ops[0].c).toBe('#FFFFFF')
  })

  it('uses a picked custom colour and marks the custom swatch selected', () => {
    const onChange = vi.fn()
    const { container } = render(<DrawingCanvas onChange={onChange} />)
    const customInput = container.querySelector('input[type="color"]') as HTMLInputElement

    fireEvent.change(customInput, { target: { value: '#00ff00' } })
    draw(screen.getByLabelText('Drawing canvas'), [
      [40, 30],
      [80, 60],
    ])

    expect(onChange.mock.calls.at(-1)?.[0].ops[0].c).toBe('#00ff00')
    expect(container.querySelector('label.sw')).toHaveAttribute('aria-pressed', 'true')
  })

  it('stores the brush-size slider value on the next stroke', () => {
    const onChange = vi.fn()
    render(<DrawingCanvas onChange={onChange} />)
    fireEvent.change(screen.getByLabelText('Brush size'), { target: { value: '30' } })

    draw(screen.getByLabelText('Drawing canvas'), [
      [40, 30],
      [80, 60],
    ])

    expect(onChange.mock.calls.at(-1)?.[0].ops[0].s).toBe(30)
  })

  it('produces a fill op at the pointer position when the fill tool is active', () => {
    const onChange = vi.fn()
    render(<DrawingCanvas onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Fill tool' }))

    fireEvent.pointerDown(screen.getByLabelText('Drawing canvas'), { pointerId: 1, clientX: 200, clientY: 150 })

    const strokes = onChange.mock.calls.at(-1)?.[0]
    expect(strokes.ops).toEqual([{ t: 'fill', c: '#1E2330', p: [[0.5, 0.5]] }])
  })

  it('disables undo and clear until there is a drawing, then undo removes the last op', () => {
    const onChange = vi.fn()
    render(<DrawingCanvas onChange={onChange} />)
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Clear drawing' })).toBeDisabled()

    const canvas = screen.getByLabelText('Drawing canvas')
    draw(canvas, [[40, 30], [80, 60]])
    draw(canvas, [[10, 10], [20, 20]])
    expect(onChange.mock.calls.at(-1)?.[0].ops).toHaveLength(2)

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(onChange.mock.calls.at(-1)?.[0].ops).toHaveLength(1)
  })

  it('seeds the drawing from initialStrokes (draft restore)', () => {
    const onChange = vi.fn()
    const initialStrokes = {
      v: 1 as const,
      w: 800,
      h: 600,
      ops: [{ t: 'brush' as const, c: '#C8381F', s: 6, p: [[0.1, 0.1], [0.2, 0.2]] as Array<[number, number]> }],
    }
    render(<DrawingCanvas onChange={onChange} initialStrokes={initialStrokes} />)

    expect(screen.getByRole('button', { name: 'Undo' })).not.toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(onChange.mock.calls.at(-1)?.[0].ops).toEqual([])
  })

  it('clear removes every operation', () => {
    const onChange = vi.fn()
    render(<DrawingCanvas onChange={onChange} />)
    draw(screen.getByLabelText('Drawing canvas'), [[40, 30], [80, 60]])

    fireEvent.click(screen.getByRole('button', { name: 'Clear drawing' }))

    expect(onChange.mock.calls.at(-1)?.[0].ops).toEqual([])
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled()
  })
})
