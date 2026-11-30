import { describe, expect, it } from 'vitest'
import { floodFill, hexToRgb } from './floodfill'

const WHITE: [number, number, number] = [255, 255, 255]
const BLACK: [number, number, number] = [0, 0, 0]
const RED: [number, number, number] = [255, 0, 0]

const makeBuffer = (width: number, height: number, colour: [number, number, number]): Uint8ClampedArray => {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = colour[0]
    data[i * 4 + 1] = colour[1]
    data[i * 4 + 2] = colour[2]
    data[i * 4 + 3] = 255
  }
  return data
}

const setPixel = (
  data: Uint8ClampedArray,
  width: number,
  x: number,
  y: number,
  colour: [number, number, number],
): void => {
  const i = (y * width + x) * 4
  data[i] = colour[0]
  data[i + 1] = colour[1]
  data[i + 2] = colour[2]
  data[i + 3] = 255
}

const getPixel = (data: Uint8ClampedArray, width: number, x: number, y: number): [number, number, number] => {
  const i = (y * width + x) * 4
  return [data[i], data[i + 1], data[i + 2]]
}

/** Draws a filled square with a 1px border, i.e. a closed outline around a fillable interior. */
const drawOutlinedSquare = (
  data: Uint8ClampedArray,
  width: number,
  left: number,
  top: number,
  size: number,
  borderColour: [number, number, number],
): void => {
  for (let y = top; y < top + size; y++) {
    for (let x = left; x < left + size; x++) {
      const onBorder = x === left || x === left + size - 1 || y === top || y === top + size - 1
      if (onBorder) setPixel(data, width, x, y, borderColour)
    }
  }
}

describe('floodFill', () => {
  it('fills a closed shape from a seed inside it', () => {
    const data = makeBuffer(10, 10, WHITE)
    floodFill(data, 10, 10, 5, 5, RED, 0)
    expect(getPixel(data, 10, 5, 5)).toEqual(RED)
    expect(getPixel(data, 10, 0, 0)).toEqual(RED)
    expect(getPixel(data, 10, 9, 9)).toEqual(RED)
  })

  it('does not leak through a closed outline', () => {
    const size = 12
    const data = makeBuffer(size, size, WHITE)
    drawOutlinedSquare(data, size, 2, 2, 8, BLACK)

    floodFill(data, size, size, 5, 5, RED, 0)

    // interior filled
    expect(getPixel(data, size, 5, 5)).toEqual(RED)
    // border untouched
    expect(getPixel(data, size, 2, 2)).toEqual(BLACK)
    // outside the square untouched
    expect(getPixel(data, size, 0, 0)).toEqual(WHITE)
  })

  it('respects tolerance: fills near-matching pixels, stops at pixels outside it', () => {
    const data = makeBuffer(6, 1, WHITE)
    setPixel(data, 6, 2, 0, [250, 250, 250]) // within tolerance 5 of white
    setPixel(data, 6, 3, 0, [100, 100, 100]) // well outside tolerance 5

    floodFill(data, 6, 1, 0, 0, RED, 5)

    expect(getPixel(data, 6, 0, 0)).toEqual(RED)
    expect(getPixel(data, 6, 2, 0)).toEqual(RED)
    expect(getPixel(data, 6, 3, 0)).toEqual([100, 100, 100])
  })

  it('is a no-op when the seed area already matches the fill colour', () => {
    const data = makeBuffer(5, 5, RED)
    const before = Uint8ClampedArray.from(data)

    floodFill(data, 5, 5, 2, 2, RED, 0)

    expect(data).toEqual(before)
  })

  it('handles an edge seed without going out of bounds', () => {
    const data = makeBuffer(5, 5, WHITE)
    expect(() => floodFill(data, 5, 5, 0, 2, RED, 0)).not.toThrow()
    expect(getPixel(data, 5, 0, 2)).toEqual(RED)
    expect(getPixel(data, 5, 4, 4)).toEqual(RED)
  })

  it('handles a corner seed without going out of bounds', () => {
    const data = makeBuffer(4, 4, WHITE)
    expect(() => floodFill(data, 4, 4, 3, 3, RED, 0)).not.toThrow()
    expect(getPixel(data, 4, 3, 3)).toEqual(RED)
    expect(getPixel(data, 4, 0, 0)).toEqual(RED)
  })
})

describe('hexToRgb', () => {
  it('parses a hex colour string into an RGB tuple', () => {
    expect(hexToRgb('#1E2330')).toEqual([0x1e, 0x23, 0x30])
    expect(hexToRgb('#FFFFFF')).toEqual([255, 255, 255])
  })
})
