import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Testing Library does not auto-clean when `globals` is on in some setups, so
// unmount between tests explicitly to keep them independent.
afterEach(() => {
  cleanup()
})

// jsdom has no ResizeObserver; DrawingCanvas/StrokeView only use it to resize
// their canvas backing store, which component tests don't exercise.
if (typeof ResizeObserver === 'undefined') {
  class StubResizeObserver {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }
  globalThis.ResizeObserver = StubResizeObserver as unknown as typeof ResizeObserver
}
