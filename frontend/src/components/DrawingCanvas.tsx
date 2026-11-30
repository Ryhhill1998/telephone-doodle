import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

import type { StrokeOp, Strokes } from '../game/types'
import { LOGICAL_HEIGHT, LOGICAL_WIDTH, normalisePoint, serialiseStrokes, simplifyPoints } from '../lib/strokes'
import { drawStrokeOp, paintOps } from './canvasOps'
import { ClearIcon, FillIcon, UndoIcon } from './icons'

/** The 14 presets from the approved design, in palette order. */
const PALETTE: Array<{ label: string; hex: string }> = [
  { label: 'Black', hex: '#1E2330' },
  { label: 'Grey', hex: '#8C8676' },
  { label: 'Brown', hex: '#7A4B2A' },
  { label: 'Red', hex: '#C8381F' },
  { label: 'Pink', hex: '#F26B9B' },
  { label: 'Orange', hex: '#F08A24' },
  { label: 'Yellow', hex: '#FFD95A' },
  { label: 'Lime', hex: '#9BD13B' },
  { label: 'Green', hex: '#2E9B5B' },
  { label: 'Teal', hex: '#1FA8A0' },
  { label: 'Sky blue', hex: '#4FB3F0' },
  { label: 'Blue', hex: '#2B59C3' },
  { label: 'Purple', hex: '#7A4FC9' },
  { label: 'Skin', hex: '#F2C9A0' },
]

const ERASER_HEX = '#FFFFFF'
const DEFAULT_CUSTOM_COLOR = '#C8381F'
const CUSTOM_SWATCH_GRADIENT = 'conic-gradient(#C8381F,#FFD95A,#2E9B5B,#2B59C3,#7A4FC9,#C8381F)'
const MIN_BRUSH_SIZE = 2
const MAX_BRUSH_SIZE = 40
const DEFAULT_BRUSH_SIZE = 10
/** Drop points closer together than this (in 0..1 units) to keep payloads small. */
const MIN_POINT_DISTANCE = 2 / LOGICAL_WIDTH

const dotSizePx = (size: number): number => Math.round(4 + (size - 2) * (24 / 38))

interface DrawingCanvasProps {
  /** Called with the full `Strokes` payload after every committed change (stroke end, fill, undo, clear). */
  onChange?: (strokes: Strokes) => void
  /** Seeds the drawing with a previously-saved draft (see `game/drafts.ts`). Only read on mount. */
  initialStrokes?: Strokes
}

const DrawingCanvas = ({ onChange, initialStrokes }: DrawingCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const offscreenRef = useRef<HTMLCanvasElement | null>(null)
  const baseImageRef = useRef<ImageData | null>(null)
  const currentOpRef = useRef<StrokeOp | null>(null)
  const activePointerIdRef = useRef<number | null>(null)
  const hasPaintedInitialRef = useRef(false)

  const [ops, setOps] = useState<StrokeOp[]>(() => initialStrokes?.ops ?? [])
  const [selectedColor, setSelectedColor] = useState(PALETTE[0].hex)
  const [customColor, setCustomColor] = useState(DEFAULT_CUSTOM_COLOR)
  const [customPicked, setCustomPicked] = useState(false)
  const [colorMode, setColorMode] = useState<'preset' | 'eraser' | 'custom'>('preset')
  const [brushSize, setBrushSize] = useState(DEFAULT_BRUSH_SIZE)
  const [fillMode, setFillMode] = useState(false)

  const currentColor = colorMode === 'eraser' ? ERASER_HEX : colorMode === 'custom' ? customColor : selectedColor

  const getOffscreenContext = (): CanvasRenderingContext2D | null => {
    if (!offscreenRef.current) {
      const canvas = document.createElement('canvas')
      canvas.width = LOGICAL_WIDTH
      canvas.height = LOGICAL_HEIGHT
      offscreenRef.current = canvas
    }
    return offscreenRef.current.getContext('2d', { willReadFrequently: true })
  }

  const blit = (): void => {
    const visible = canvasRef.current
    const offscreen = offscreenRef.current
    if (!visible || !offscreen) return
    const ctx = visible.getContext('2d')
    ctx?.drawImage(offscreen, 0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, 0, 0, visible.width, visible.height)
  }

  const repaint = (nextOps: StrokeOp[]): void => {
    const ctx = getOffscreenContext()
    if (!ctx) return
    paintOps(ctx, nextOps)
    baseImageRef.current = ctx.getImageData(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT)
    blit()
  }

  const commitOps = (nextOps: StrokeOp[]): void => {
    setOps(nextOps)
    repaint(nextOps)
    onChange?.(serialiseStrokes(nextOps))
  }

  useEffect(() => {
    // Paint whatever `ops` started as. Guarded (rather than an empty deps
    // array) so this still runs exactly once at mount even though `ops` is
    // a genuine dependency of the effect body.
    if (hasPaintedInitialRef.current) return
    hasPaintedInitialRef.current = true
    repaint(ops)
  }, [ops])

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

  const pointFromEvent = (event: ReactPointerEvent<HTMLCanvasElement>): [number, number] => {
    const rect = event.currentTarget.getBoundingClientRect()
    return normalisePoint(event.clientX, event.clientY, rect)
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>): void => {
    event.preventDefault()
    const point = pointFromEvent(event)

    if (fillMode) {
      const op: StrokeOp = { t: 'fill', c: currentColor, p: [point] }
      commitOps([...ops, op])
      return
    }

    activePointerIdRef.current = event.pointerId
    event.currentTarget.setPointerCapture?.(event.pointerId)
    currentOpRef.current = { t: 'brush', c: currentColor, s: brushSize, p: [point] }

    const ctx = getOffscreenContext()
    if (ctx && baseImageRef.current) {
      ctx.putImageData(baseImageRef.current, 0, 0)
      drawStrokeOp(ctx, currentOpRef.current)
      blit()
    }
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>): void => {
    const current = currentOpRef.current
    if (!current || event.pointerId !== activePointerIdRef.current) return

    current.p.push(pointFromEvent(event))
    const ctx = getOffscreenContext()
    if (ctx && baseImageRef.current) {
      ctx.putImageData(baseImageRef.current, 0, 0)
      drawStrokeOp(ctx, current)
      blit()
    }
  }

  const endStroke = (): void => {
    const current = currentOpRef.current
    if (!current) return
    currentOpRef.current = null
    activePointerIdRef.current = null
    const simplified: StrokeOp = { ...current, p: simplifyPoints(current.p, MIN_POINT_DISTANCE) }
    commitOps([...ops, simplified])
  }

  const selectPreset = (hex: string): void => {
    setSelectedColor(hex)
    setColorMode('preset')
  }
  const selectEraser = (): void => setColorMode('eraser')
  const selectCustom = (hex: string): void => {
    setCustomColor(hex)
    setCustomPicked(true)
    setColorMode('custom')
  }

  const dot = dotSizePx(brushSize)
  const hasOps = ops.length > 0

  return (
    <div>
      <div className="canvaswrap">
        <canvas
          ref={canvasRef}
          aria-label="Drawing canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endStroke}
          onPointerCancel={endStroke}
        />
      </div>
      <div className="palette" role="group" aria-label="Colours">
        {PALETTE.map((c) => (
          <button
            key={c.hex}
            type="button"
            className="sw"
            aria-label={c.label}
            aria-pressed={colorMode === 'preset' && selectedColor === c.hex}
            onClick={() => selectPreset(c.hex)}
          >
            <span style={{ background: c.hex }} />
          </button>
        ))}
        <button
          type="button"
          className="sw eraser"
          aria-label="Eraser"
          aria-pressed={colorMode === 'eraser'}
          onClick={selectEraser}
        >
          <span style={{ background: ERASER_HEX }} />
        </button>
        <label className="sw" aria-label="Custom colour" aria-pressed={colorMode === 'custom'}>
          <span style={{ background: customPicked ? customColor : CUSTOM_SWATCH_GRADIENT }} />
          <input
            type="color"
            aria-label="Custom colour"
            value={customColor}
            onChange={(event) => selectCustom(event.target.value)}
          />
        </label>
      </div>
      <div className="tools">
        <button
          type="button"
          className="iconbtn"
          aria-label="Fill tool"
          aria-pressed={fillMode}
          onClick={() => setFillMode((f) => !f)}
        >
          <FillIcon />
        </button>
        <span className="dotbox" aria-hidden="true">
          <i style={{ width: dot, height: dot }} />
        </span>
        <input
          type="range"
          min={MIN_BRUSH_SIZE}
          max={MAX_BRUSH_SIZE}
          value={brushSize}
          aria-label="Brush size"
          onChange={(event) => setBrushSize(Number(event.target.value))}
        />
        <button type="button" className="iconbtn" aria-label="Undo" disabled={!hasOps} onClick={() => commitOps(ops.slice(0, -1))}>
          <UndoIcon />
        </button>
        <button type="button" className="iconbtn" aria-label="Clear drawing" disabled={!hasOps} onClick={() => commitOps([])}>
          <ClearIcon />
        </button>
      </div>
    </div>
  )
}

export { DrawingCanvas }
export type { DrawingCanvasProps }
