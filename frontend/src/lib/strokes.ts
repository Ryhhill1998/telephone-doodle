/** Pure helpers around the `Strokes` drawing format defined in `game/types.ts`,
 * which mirrors `backend/api/schemas.py` -- keep the limits below in sync by hand. */

import type { StrokeOp, Strokes } from '../game/types'

const LOGICAL_WIDTH = 800
const LOGICAL_HEIGHT = 600
const MAX_OPERATIONS = 500
const MAX_POINTS = 20_000

interface ClientRect {
  left: number
  top: number
  width: number
  height: number
}

type Point = [number, number]

/** Converts a pointer-event client position into a 0..1 fraction of the canvas, clamped to it. */
const normalisePoint = (clientX: number, clientY: number, rect: ClientRect): Point => {
  const x = rect.width === 0 ? 0 : (clientX - rect.left) / rect.width
  const y = rect.height === 0 ? 0 : (clientY - rect.top) / rect.height
  return [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))]
}

/** Drops points that fall within `minDistance` (in 0..1 units) of the last kept point,
 * always keeping the first and last point so the stroke's shape is preserved. */
const simplifyPoints = (points: Point[], minDistance: number): Point[] => {
  if (points.length <= 2) return points

  const kept: Point[] = [points[0]]
  for (let i = 1; i < points.length - 1; i++) {
    const [lastX, lastY] = kept[kept.length - 1]
    const [x, y] = points[i]
    if (Math.hypot(x - lastX, y - lastY) >= minDistance) kept.push(points[i])
  }
  kept.push(points[points.length - 1])
  return kept
}

const serialiseStrokes = (ops: StrokeOp[]): Strokes => ({
  v: 1,
  w: LOGICAL_WIDTH,
  h: LOGICAL_HEIGHT,
  ops,
})

const opCount = (strokes: Strokes): number => strokes.ops.length

const pointCount = (strokes: Strokes): number => strokes.ops.reduce((total, op) => total + op.p.length, 0)

/** True once a drawing has reached the backend's operation or point limit, so the
 * caller can stop adding operations instead of failing on submit. */
const isAtCapacity = (strokes: Strokes): boolean =>
  opCount(strokes) >= MAX_OPERATIONS || pointCount(strokes) >= MAX_POINTS

const estimateSerialisedSize = (strokes: Strokes): number => JSON.stringify(strokes).length

export {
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
}
export type { ClientRect, Point }
