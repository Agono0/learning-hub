/**
 * What the user sees when opening a study room fails.
 *
 * The rooms route answers 404 `room_not_found` for a code no room exists under, and 502
 * `server_unreachable` when the worker is down or answered something unusable. Both used to arrive
 * as a fabricated empty room, so nothing here may fall back to showing a room: an unrecognized
 * failure says it could not open the room and lets the user retry.
 */
import { HubApiError } from '@/lib/transport'

export type RoomErrorCode = 'room_not_found' | 'server_unreachable' | 'unknown'

/** The failure kind behind an error thrown by apiGet/apiSend for the rooms route. */
export function roomErrorCode(err: unknown): RoomErrorCode {
  const status = err instanceof HubApiError ? err.status : 0
  const message = err instanceof HubApiError ? err.message : ''
  if (status === 404 || message === 'room_not_found') return 'room_not_found'
  if (status === 502 || message === 'server_unreachable') return 'server_unreachable'
  return 'unknown'
}

const KEYS: Record<RoomErrorCode, string> = {
  room_not_found: 'rooms.error.notFound',
  server_unreachable: 'rooms.error.serverUnreachable',
  unknown: 'rooms.error.generic',
}

/** The catalog key for a room-open failure, so the same failure reads correctly in every locale. */
export function roomErrorKey(err: unknown): string {
  return KEYS[roomErrorCode(err)]
}
