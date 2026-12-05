/** Interruption in a room (spec 08 file 29, AMB-2904). */
import { describe, expect, it } from 'vitest'
import {
  ROOM_AWAY_REMOVE_MINUTES,
  ROOM_PAYLOAD_FIELDS,
  hostCanResumeOthers,
  presenceAfterInterruption,
  rejoinPosition,
  removalAfterAway,
  roomAffectedByInterruption,
} from '../src/focus/resume/room-presence'

describe('presence', () => {
  it('shows paused only when the participant shares presence, and never a reason', () => {
    expect(presenceAfterInterruption(true)).toEqual({ shown: true, state: 'paused', reason: null })
    expect(presenceAfterInterruption(false)).toEqual({ shown: false, state: 'away', reason: null })
  })

  it('leaves everyone else alone', () => {
    expect(roomAffectedByInterruption()).toBe(false)
  })
})

describe('coming back', () => {
  it('rejoins at the room position, not the paused one', () => {
    expect(rejoinPosition(900)).toBe(900)
    expect(rejoinPosition(-5)).toBe(0)
  })

  it('removes a participant after thirty minutes with a neutral note', () => {
    expect(ROOM_AWAY_REMOVE_MINUTES).toBe(30)
    expect(removalAfterAway(29)).toBeNull()
    expect(removalAfterAway(30)).toEqual({
      removed: true,
      noteKey: 'focStart.discard.roomLeft',
    })
  })
})

describe('limits', () => {
  it('does not let a host resume anyone else', () => {
    expect(hostCanResumeOthers()).toBe(false)
  })

  it('sends presence and nothing else to the room', () => {
    expect(ROOM_PAYLOAD_FIELDS).toEqual(['presence'])
  })
})
