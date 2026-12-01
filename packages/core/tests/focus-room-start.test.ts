/** Starting in a room or with a partner (spec 08 file 27, AMB-2703). */
import { describe, expect, it } from 'vitest'
import {
  ROOM_COUNTDOWN_SECONDS,
  ROOM_PAYLOAD_FIELDS,
  leavingRoomEndsSession,
  participantStartMs,
  readyToStart,
  roomStartPayload,
  sessionCreatedFor,
} from '../src/focus/start/room-start'

describe('what is shared', () => {
  it('shares the planned length and the start moment and nothing else', () => {
    const payload = roomStartPayload(45, 1_800_000)
    expect(payload).toEqual({ plannedMinutes: 45, startsAtMs: 1_800_000 })
    expect(Object.keys(payload).sort()).toEqual([...ROOM_PAYLOAD_FIELDS].sort())
    for (const field of ['scene', 'sceneId', 'volumePct', 'soundSummary', 'breakIntervalMin']) {
      expect(payload).not.toHaveProperty(field)
    }
  })

  it('counts three seconds on each device', () => {
    expect(ROOM_COUNTDOWN_SECONDS).toBe(3)
  })
})

describe('confirmation', () => {
  it('starts only when every device is ready', () => {
    expect(
      readyToStart([
        { deviceId: 'a', ready: true },
        { deviceId: 'b', ready: true },
      ]),
    ).toBe(true)
    expect(
      readyToStart([
        { deviceId: 'a', ready: true },
        { deviceId: 'b', ready: false },
      ]),
    ).toBe(false)
    expect(readyToStart([])).toBe(false)
  })

  it('creates no session for a person who did not confirm', () => {
    expect(sessionCreatedFor(false)).toBe(false)
    expect(sessionCreatedFor(true)).toBe(true)
  })
})

describe('joining and leaving', () => {
  it('starts a late joiner at their own moment', () => {
    expect(participantStartMs(1_000, 4_000)).toBe(4_000)
    expect(participantStartMs(1_000, 500)).toBe(1_000)
  })

  it('keeps the session when the room is left', () => {
    expect(leavingRoomEndsSession()).toBe(false)
  })
})
