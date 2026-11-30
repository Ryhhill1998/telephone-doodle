/** Replays a drawing's operation list onto a 2D canvas context. Shared by
 * `DrawingCanvas` (the editable view) and `StrokeView` (the read-only one) so
 * both render identical pixels. Ported from `frontend/design/prototype.html`'s
 * reference `strokeOp`/`fillOp`/`paintAll`. */

import type { StrokeOp } from '../game/types'
import { floodFill, hexToRgb } from '../lib/floodfill'
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../lib/strokes'

const FILL_TOLERANCE = 48

const drawStrokeOp = (ctx: CanvasRenderingContext2D, op: StrokeOp): void => {
  const size = op.s ?? 1
  const points = op.p.map(([x, y]): [number, number] => [x * LOGICAL_WIDTH, y * LOGICAL_HEIGHT])

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = op.c
  ctx.fillStyle = op.c
  ctx.lineWidth = size

  if (points.length === 1) {
    const [x, y] = points[0]
    ctx.beginPath()
    ctx.arc(x, y, size / 2, 0, Math.PI * 2)
    ctx.fill()
  } else {
    ctx.beginPath()
    ctx.moveTo(points[0][0], points[0][1])
    for (let i = 1; i < points.length - 1; i++) {
      const midX = (points[i][0] + points[i + 1][0]) / 2
      const midY = (points[i][1] + points[i + 1][1]) / 2
      ctx.quadraticCurveTo(points[i][0], points[i][1], midX, midY)
    }
    const [lastX, lastY] = points[points.length - 1]
    ctx.lineTo(lastX, lastY)
    ctx.stroke()
  }
  ctx.restore()
}

const applyFillOp = (ctx: CanvasRenderingContext2D, op: StrokeOp): void => {
  const image = ctx.getImageData(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT)
  const seedX = Math.min(LOGICAL_WIDTH - 1, Math.max(0, Math.round(op.p[0][0] * LOGICAL_WIDTH)))
  const seedY = Math.min(LOGICAL_HEIGHT - 1, Math.max(0, Math.round(op.p[0][1] * LOGICAL_HEIGHT)))
  floodFill(image.data, LOGICAL_WIDTH, LOGICAL_HEIGHT, seedX, seedY, hexToRgb(op.c), FILL_TOLERANCE)
  ctx.putImageData(image, 0, 0)
}

/** Paints a white background, then replays every operation in order. */
const paintOps = (ctx: CanvasRenderingContext2D, ops: StrokeOp[]): void => {
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT)
  ops.forEach((op) => (op.t === 'brush' ? drawStrokeOp(ctx, op) : applyFillOp(ctx, op)))
}

export { applyFillOp, drawStrokeOp, paintOps }
