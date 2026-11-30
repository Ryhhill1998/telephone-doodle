import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('config', () => {
  it('derives a same-origin ws:// url when VITE_API_URL is empty', async () => {
    vi.stubEnv('VITE_API_URL', '')

    const { httpBaseUrl, wsBaseUrl } = await import('./config')

    expect(httpBaseUrl).toBe('')
    expect(wsBaseUrl).toBe(`ws://${window.location.host}`)
  })

  it('derives the ws(s) url from an absolute VITE_API_URL', async () => {
    vi.stubEnv('VITE_API_URL', 'https://api.example.com')

    const { httpBaseUrl, wsBaseUrl } = await import('./config')

    expect(httpBaseUrl).toBe('https://api.example.com')
    expect(wsBaseUrl).toBe('wss://api.example.com')
  })

  it('swaps http for ws when VITE_API_URL is not https', async () => {
    vi.stubEnv('VITE_API_URL', 'http://127.0.0.1:8000')

    const { wsBaseUrl } = await import('./config')

    expect(wsBaseUrl).toBe('ws://127.0.0.1:8000')
  })
})
