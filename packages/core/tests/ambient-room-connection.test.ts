import { describe, expect, it } from 'vitest'
import {
  BACKOFF,
  ROOM_CLOSED_KEY,
  ROOM_FAILED_EVENT,
  ROOM_RECONNECT_EVENT,
  connectionPlan,
  nextBackoff,
  personalSessionUnaffected,
  presenceAfterReconnect,
  resyncTimer,
  roomError,
} from '../src/ambient/room-connection'

describe('room reconnection and failure states (AMB-806)', () => {
  it('backs off from one second to thirty and stops at six attempts', () => {
    expect(BACKOFF).toEqual({ startMs: 1_000, maxMs: 30_000, maxAttempts: 6 })
    expect([0, 1, 2, 3, 4, 5].map(nextBackoff)).toEqual([
      1_000, 2_000, 4_000, 8_000, 16_000, 30_000,
    ])
    expect(nextBackoff(9)).toBe(30_000)
  })

  it('asks for a manual retry once the attempts are spent', () => {
    expect(connectionPlan({ attempt: 0, userLeft: false, roomClosedWhileOffline: false })).toEqual({
      action: 'retry',
      delayMs: 1_000,
      messageKey: null,
    })
    expect(
      connectionPlan({
        attempt: BACKOFF.maxAttempts,
        userLeft: false,
        roomClosedWhileOffline: false,
      }).action,
    ).toBe('manual-retry')
  })

  it('says the room closed and keeps the personal session when it closed offline', () => {
    const plan = connectionPlan({ attempt: 1, userLeft: false, roomClosedWhileOffline: true })
    expect(plan.action).toBe('room-closed')
    expect(plan.messageKey).toBe(ROOM_CLOSED_KEY)
    expect(personalSessionUnaffected()).toEqual({ timer: 'independent', studyLog: 'independent' })
  })

  it('never rejoins a room the user left', () => {
    expect(connectionPlan({ attempt: 0, userLeft: true, roomClosedWhileOffline: false })).toEqual({
      action: 'stay-out',
      delayMs: 0,
      messageKey: null,
    })
  })

  it('resyncs the shared timer from the server without replaying events', () => {
    expect(resyncTimer(600_000)).toEqual({
      remainingMs: 600_000,
      replayMissedEvents: false,
      event: ROOM_RECONNECT_EVENT,
    })
    expect(resyncTimer(-1).remainingMs).toBe(0)
  })

  it('re-announces the current presence state after a reconnect', () => {
    expect(presenceAfterReconnect()).toEqual({ announce: 'current-state', stale: false })
  })

  it('shows a code and a retry and says nothing about other participants', () => {
    expect(roomError('room_full')).toEqual({
      code: 'room_full',
      retry: true,
      participantInfo: null,
      event: ROOM_FAILED_EVENT,
    })
  })
})
