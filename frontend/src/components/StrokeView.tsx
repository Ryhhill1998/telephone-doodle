import { useEffect, useRef } from 'react'

import type { Strokes } from '../game/types'
import { paintOps } from './canvasOps'

interface StrokeViewProps {
  strokes: Strokes | null
  label?: string
}

/** Read-only renderer for a finished (or in-progress, for a live reveal) drawing.
 * Caches the rendered bitmap keyed by the `strokes` reference, so resizing or an
 * unrelated parent re-render never re-runs the flood fill. */
const StrokeView = ({ strokes, label = 'Drawing' }: StrokeViewProps) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const bitmapRef = useRef<HTMLCanvasElement | null>(null)
  const paintedForRef = useRef<Strokes | null>(null)

  const blit = (): void => {
    const visible = canvasRef.current
    const bitmap = bitmapRef.current
    if (!visible) return
    const ctx = visible.getContext('2d')
    if (!ctx) return
    if (!bitmap) {
      ctx.clearRect(0, 0, visible.width, visible.height)
      return
    }
    ctx.drawImage(bitmap, 0, 0, bitmap.width, bitmap.height, 0, 0, visible.width, visible.height)
  }

  useEffect(() => {
    if (!strokes) {
      bitmapRef.current = null
      paintedForRef.current = null
      blit()
      return
    }
    if (paintedForRef.current === strokes && bitmapRef.current) {
      blit()
      return
    }

    const bitmap = bitmapRef.current ?? document.createElement('canvas')
    bitmap.width = strokes.w
    bitmap.height = strokes.h
    const ctx = bitmap.getContext('2d', { willReadFrequently: true })
    if (ctx) paintOps(ctx, strokes.ops)
    bitmapRef.current = bitmap
    paintedForRef.current = strokes
    blit()
  }, [strokes])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const resize = (): void => {
      const rect = canvas.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      const width = Math.max(1, Math.round(rect.width * dpr))
      const height = Math.max(1, Math.round(rect.height * dpr))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      blit()
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

  return (
    <div className="canvaswrap">
      <canvas ref={canvasRef} role="img" aria-label={label} />
    </div>
  )
}

export { StrokeView }
export type { StrokeViewProps }
