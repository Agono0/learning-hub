import { describe, expect, it } from 'vitest'
import { HubApiError } from '@/lib/transport'
import { roomErrorCode, roomErrorKey } from '@/lib/room-error'

/**
 * The rooms route answers 404 `room_not_found` for a code with no room behind it and 502
 * `server_unreachable` when the worker is down or replied garbage. The page maps those failures
 * to catalog keys so a wrong code never shows an empty room and an outage never looks like one.
 */
describe('room error mapping', () => {
  it('maps the 404 room_not_found reply to the not-found message key', () => {
    const err = new HubApiError(404, 'room_not_found')
    expect(roomErrorCode(err)).toBe('room_not_found')
    expect(roomErrorKey(err)).toBe('rooms.error.notFound')
  })

  it('maps the 502 server_unreachable reply to the outage message key', () => {
    const err = new HubApiError(502, 'server_unreachable')
    expect(roomErrorCode(err)).toBe('server_unreachable')
    expect(roomErrorKey(err)).toBe('rooms.error.serverUnreachable')
  })

  it('recognizes the codes even when the transport surfaces another status', () => {
    expect(roomErrorCode(new HubApiError(500, 'room_not_found'))).toBe('room_not_found')
    expect(roomErrorCode(new HubApiError(500, 'server_unreachable'))).toBe('server_unreachable')
  })

  it('an unrecognized failure is generic, never silent', () => {
    const err = new HubApiError(500, 'Request failed (500)')
    expect(roomErrorCode(err)).toBe('unknown')
    expect(roomErrorKey(err)).toBe('rooms.error.generic')
    expect(roomErrorKey(new Error('boom'))).toBe('rooms.error.generic')
  })
})
