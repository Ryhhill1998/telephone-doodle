/** Scanline flood fill over a raw RGBA pixel buffer (e.g. `ImageData.data`).
 * Ported from `frontend/design/prototype.html`'s reference `floodFill`. */

type Rgb = [number, number, number]

const SEED_COLOUR_TOLERANCE = 2

const pixelMatches = (
  data: Uint8ClampedArray,
  pixelIndex: number,
  r: number,
  g: number,
  b: number,
  tolerance: number,
): boolean =>
  Math.abs(data[pixelIndex * 4] - r) <= tolerance &&
  Math.abs(data[pixelIndex * 4 + 1] - g) <= tolerance &&
  Math.abs(data[pixelIndex * 4 + 2] - b) <= tolerance

const floodFill = (
  data: Uint8ClampedArray,
  width: number,
  height: number,
  seedX: number,
  seedY: number,
  colour: Rgb,
  tolerance: number,
): void => {
  const [r, g, b] = colour
  const seedIndex = seedY * width + seedX
  if (pixelMatches(data, seedIndex, r, g, b, SEED_COLOUR_TOLERANCE)) return

  const targetR = data[seedIndex * 4]
  const targetG = data[seedIndex * 4 + 1]
  const targetB = data[seedIndex * 4 + 2]
  const inRange = (pixelIndex: number) => pixelMatches(data, pixelIndex, targetR, targetG, targetB, tolerance)

  const seen = new Uint8Array(width * height)
  const stack: Array<[number, number]> = [[seedX, seedY]]

  while (stack.length > 0) {
    const [x, y] = stack.pop() as [number, number]
    const rowStart = y * width
    if (seen[rowStart + x] || !inRange(rowStart + x)) continue

    let left = x
    let right = x
    while (left > 0 && !seen[rowStart + left - 1] && inRange(rowStart + left - 1)) left--
    while (right < width - 1 && !seen[rowStart + right + 1] && inRange(rowStart + right + 1)) right++

    for (let k = left; k <= right; k++) {
      const pixelIndex = rowStart + k
      seen[pixelIndex] = 1
      data[pixelIndex * 4] = r
      data[pixelIndex * 4 + 1] = g
      data[pixelIndex * 4 + 2] = b
      data[pixelIndex * 4 + 3] = 255
      if (y > 0 && !seen[pixelIndex - width] && inRange(pixelIndex - width)) stack.push([k, y - 1])
      if (y < height - 1 && !seen[pixelIndex + width] && inRange(pixelIndex + width)) stack.push([k, y + 1])
    }
  }
}

const hexToRgb = (hex: string): Rgb => [
  Number.parseInt(hex.slice(1, 3), 16),
  Number.parseInt(hex.slice(3, 5), 16),
  Number.parseInt(hex.slice(5, 7), 16),
]

export { floodFill, hexToRgb }
export type { Rgb }
