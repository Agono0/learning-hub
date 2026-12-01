import { describe, expect, it } from 'vitest'
import {
  SOCKET_BACKOFF_CAP_MS,
  SOCKET_MAX_RECONNECT_ATTEMPTS,
  SOCKET_STATUSES,
  explicitCloseClearsTimers,
  frameType,
  joinSentOnEveryOpen,
  refusalStopsReconnect,
  shouldReconnect,
  socketReconnectDelayMs,
} from '../src/platform-live-socket'

describe('live study socket (PLAT-957)', () => {
  it('backs off exponentially and caps the wait (rule 1)', () => {
    expect(socketReconnectDelayMs(1)).toBe(2000)
    expect(socketReconnectDelayMs(2)).toBe(4000)
    expect(socketReconnectDelayMs(10)).toBe(SOCKET_BACKOFF_CAP_MS)
  })

  it('stops after the attempt cap, on an explicit close, and on a refusal (rules 1, 4)', () => {
    expect(SOCKET_MAX_RECONNECT_ATTEMPTS).toBe(5)
    expect(shouldReconnect(1)).toBe(true)
    expect(shouldReconnect(4)).toBe(true)
    expect(shouldReconnect(5)).toBe(false)
    expect(shouldReconnect(1, { closedExplicitly: true })).toBe(false)
    expect(shouldReconnect(1, { refused: true })).toBe(false)
  })

  it('sends a fresh join payload on every open (rule 2)', () => {
    expect(joinSentOnEveryOpen()).toBe(true)
  })

  it('routes frames by type only (rule 3)', () => {
    expect(frameType({ type: 'room-state', rooms: [] })).toBe('room-state')
    expect(frameType({ type: 'chat' })).toBe('chat')
    expect(frameType({ type: 7 })).toBeNull()
    expect(frameType(null)).toBeNull()
    expect(frameType('room-state')).toBeNull()
  })

  it('reports the four UI states and leaks no timers (rules 4, 6)', () => {
    expect(SOCKET_STATUSES).toEqual(['disconnected', 'connecting', 'connected', 'error'])
    expect(refusalStopsReconnect()).toBe(true)
    expect(explicitCloseClearsTimers()).toBe(true)
  })
})
