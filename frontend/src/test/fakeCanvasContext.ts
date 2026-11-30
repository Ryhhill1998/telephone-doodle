import { vi } from 'vitest'

/** jsdom has no real canvas, so component tests stub just enough of the 2D
 * context API for `canvasOps.ts` to run without throwing. Pixel-level
 * correctness of drawing/filling is covered by `lib/floodfill.test.ts`. */
const LOGICAL_WIDTH = 800
const LOGICAL_HEIGHT = 600

const createFakeContext = (): CanvasRenderingContext2D => {
  const context = {
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillRect: vi.fn(),
    clearRect: vi.fn(),
    drawImage: vi.fn(),
    getImageData: vi.fn(() => ({
      data: new Uint8ClampedArray(LOGICAL_WIDTH * LOGICAL_HEIGHT * 4),
      width: LOGICAL_WIDTH,
      height: LOGICAL_HEIGHT,
      colorSpace: 'srgb' as PredefinedColorSpace,
    })),
    putImageData: vi.fn(),
    strokeStyle: '',
    fillStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
  }
  return context as unknown as CanvasRenderingContext2D
}

/** Stubs `HTMLCanvasElement.getContext` (always returns a fresh fake context)
 * and gives every canvas/element a non-zero `getBoundingClientRect`, so
 * pointer-to-canvas coordinate math produces real numbers instead of NaN. */
const installFakeCanvas = (rect: { width: number; height: number } = { width: 400, height: 300 }): void => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => createFakeContext())
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    width: rect.width,
    height: rect.height,
    right: rect.width,
    bottom: rect.height,
    x: 0,
    y: 0,
    toJSON: () => '',
  })
}

export { installFakeCanvas }
