import { describe, expect, it } from 'vitest'
import type { StrokeOp } from '../game/types'
import {
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  MAX_OPERATIONS,
  MAX_POINTS,
  estimateSerialisedSize,
  isAtCapacity,
  normalisePoint,
  opCount,
  pointCount,
  serialiseStrokes,
  simplifyPoints,
} from './strokes'

const RECT = { left: 100, top: 50, width: 200, height: 150 }

describe('normalisePoint', () => {
  it('converts a client position to a 0..1 fraction of the rect', () => {
    expect(normalisePoint(200, 125, RECT)).toEqual([0.5, 0.5])
  })

  it('clamps positions outside the rect to 0..1', () => {
    expect(normalisePoint(0, 0, RECT)).toEqual([0, 0])
    expect(normalisePoint(1000, 1000, RECT)).toEqual([1, 1])
  })
})

describe('simplifyPoints', () => {
  it('keeps points at least minDistance apart, and always the first and last', () => {
    const points: Array<[number, number]> = [
      [0, 0],
      [0.001, 0],
      [0.002, 0],
      [0.05, 0],
      [0.999, 0],
    ]
    expect(simplifyPoints(points, 0.01)).toEqual([
      [0, 0],
      [0.05, 0],
      [0.999, 0],
    ])
  })

  it('leaves short paths untouched', () => {
    const points: Array<[number, number]> = [[0, 0], [1, 1]]
    expect(simplifyPoints(points, 0.5)).toEqual(points)
  })
})

describe('serialiseStrokes', () => {
  it('wraps operations in the fixed 800x600, v1 envelope', () => {
    const ops: StrokeOp[] = [{ t: 'brush', c: '#1E2330', s: 4, p: [[0.1, 0.1]] }]
    expect(serialiseStrokes(ops)).toEqual({ v: 1, w: LOGICAL_WIDTH, h: LOGICAL_HEIGHT, ops })
  })
})

describe('opCount / pointCount / isAtCapacity', () => {
  it('counts operations and points across the drawing', () => {
    const strokes = serialiseStrokes([
      { t: 'brush', c: '#1E2330', s: 4, p: [[0, 0], [1, 1]] },
      { t: 'fill', c: '#F08A24', p: [[0.4, 0.4]] },
    ])
    expect(opCount(strokes)).toBe(2)
    expect(pointCount(strokes)).toBe(3)
    expect(isAtCapacity(strokes)).toBe(false)
  })

  it('is at capacity once the operation limit is reached', () => {
    const ops: StrokeOp[] = Array.from({ length: MAX_OPERATIONS }, () => ({
      t: 'fill',
      c: '#F08A24',
      p: [[0.4, 0.4]],
    }))
    expect(isAtCapacity(serialiseStrokes(ops))).toBe(true)
  })

  it('is at capacity once the point limit is reached', () => {
    const ops: StrokeOp[] = [{ t: 'brush', c: '#1E2330', s: 4, p: Array(MAX_POINTS).fill([0, 0]) }]
    expect(isAtCapacity(serialiseStrokes(ops))).toBe(true)
  })
})

describe('estimateSerialisedSize', () => {
  it('grows as more operations are added', () => {
    const small = serialiseStrokes([{ t: 'brush', c: '#1E2330', s: 4, p: [[0, 0]] }])
    const large = serialiseStrokes([
      { t: 'brush', c: '#1E2330', s: 4, p: [[0, 0], [0.1, 0.1], [0.2, 0.2]] },
      { t: 'fill', c: '#F08A24', p: [[0.4, 0.4]] },
    ])
    expect(estimateSerialisedSize(large)).toBeGreaterThan(estimateSerialisedSize(small))
  })
})
