import { httpBaseUrl } from '../config'

type ApiErrorKind = 'invalid' | 'rate_limited' | 'server_full' | 'room_not_found'

interface CreateRoomData {
  code: string
  token: string
  playerId: number
}

interface JoinRoomData {
  token: string
  playerId: number
}

type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiErrorKind }

const errorFor = (status: number): ApiErrorKind => {
  if (status === 429) return 'rate_limited'
  if (status === 503) return 'server_full'
  if (status === 404) return 'room_not_found'
  return 'invalid'
}

const post = (path: string, body: unknown): Promise<Response> =>
  fetch(`${httpBaseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

const createRoom = async (name: string): Promise<ApiResult<CreateRoomData>> => {
  const response = await post('/api/rooms', { name })
  if (!response.ok) return { ok: false, error: errorFor(response.status) }

  const body = (await response.json()) as { code: string; token: string; player_id: number }
  return { ok: true, data: { code: body.code, token: body.token, playerId: body.player_id } }
}

const joinRoom = async (code: string, name: string): Promise<ApiResult<JoinRoomData>> => {
  const response = await post(`/api/rooms/${code}/join`, { name })
  if (!response.ok) return { ok: false, error: errorFor(response.status) }

  const body = (await response.json()) as { token: string; player_id: number }
  return { ok: true, data: { token: body.token, playerId: body.player_id } }
}

export { createRoom, joinRoom }
export type { ApiErrorKind, ApiResult, CreateRoomData, JoinRoomData }
