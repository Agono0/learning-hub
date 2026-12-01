/** A clock in a room and on a shared display (spec 08 file 30, AMB-3004). */
import { describe, expect, it } from 'vitest'
import {
  participantTimeReconciled,
  roomClock,
  roomClockFormat,
  sharedDisplayClock,
  showsZone,
  wallClockSynchronised,
} from '../src/focus/clock/room-clock'

describe('the room clock', () => {
  it('shows the host time, labelled as the room time, only if the host enabled it', () => {
    expect(roomClock(true)).toEqual({ shows: true, label: 'room-time', source: 'host' })
    expect(roomClock(false)).toEqual({ shows: false, label: null, source: 'none' })
  })

  it('shows the display device time on a shared display', () => {
    expect(sharedDisplayClock()).toEqual({ shows: true, label: null, source: 'display' })
  })

  it('takes the room format from the host', () => {
    expect(roomClockFormat('digital-24')).toBe('digital-24')
  })
})

describe('what is never shared', () => {
  it('does not synchronise the wall clock', () => {
    expect(wallClockSynchronised()).toBe(false)
  })

  it('does not tell a participant their time differs', () => {
    expect(participantTimeReconciled()).toBe(false)
  })

  it('shows no zone on a shared display', () => {
    expect(showsZone()).toBe(false)
  })
})
