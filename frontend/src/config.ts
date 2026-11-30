/**
 * `VITE_API_URL` is empty in dev, so HTTP requests go to relative `/api/...`
 * paths and Vite's dev server proxy (`vite.config.ts`) forwards them to the
 * local backend. In production it is the Cloud Run origin. The WebSocket
 * base is derived from it: same-origin `ws(s)://` in dev, `http(s)` swapped
 * for `ws(s)` otherwise.
 */
const httpBaseUrl: string = import.meta.env.VITE_API_URL ?? ''

const wsBaseUrl: string =
  httpBaseUrl === ''
    ? `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}`
    : httpBaseUrl.replace(/^http/, 'ws')

export { httpBaseUrl, wsBaseUrl }
