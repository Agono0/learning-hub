import { describe, expect, it } from 'vitest'
import {
  localWallClockInstant,
  nextReminderAt,
  reminderAfterZoneChange,
  reminderAlarm,
} from '../src/habits/reminder-schedule'

describe('localWallClockInstant', () => {
  it('turns a local cue into a UTC instant', () => {
    // 09:00 in Cairo (+02:00) is 07:00Z.
    expect(localWallClockInstant('2026-03-01', 9 * 60, 120)).toBe('2026-03-01T07:00:00.000Z')
    // The same wall clock in New York (-05:00) is 14:00Z.
    expect(localWallClockInstant('2026-03-01', 9 * 60, -300)).toBe('2026-03-01T14:00:00.000Z')
  })

  it('handles a cue before the local day starts', () => {
    expect(localWallClockInstant('2026-03-01', 0, 120)).toBe('2026-02-28T22:00:00.000Z')
  })
})

describe('nextReminderAt (AMB-302 rule 7)', () => {
  it('keeps today when the cue is still ahead', () => {
    expect(
      nextReminderAt({
        cueMinutes: 9 * 60,
        localDate: '2026-03-01',
        offsetMinutes: 120,
        now: '2026-03-01T06:00:00.000Z',
      }),
    ).toBe('2026-03-01T07:00:00.000Z')
  })

  it('moves to tomorrow rather than firing in the past', () => {
    expect(
      nextReminderAt({
        cueMinutes: 9 * 60,
        localDate: '2026-03-01',
        offsetMinutes: 120,
        now: '2026-03-01T08:00:00.000Z',
      }),
    ).toBe('2026-03-02T07:00:00.000Z')
  })

  it('crosses a month end when it moves a day', () => {
    expect(
      nextReminderAt({
        cueMinutes: 7 * 60,
        localDate: '2026-02-28',
        offsetMinutes: 0,
        now: '2026-02-28T09:00:00.000Z',
      }),
    ).toBe('2026-03-01T07:00:00.000Z')
  })
})

describe('reminderAfterZoneChange', () => {
  it('moves the instant and reports the move', () => {
    const result = reminderAfterZoneChange({
      cueMinutes: 9 * 60,
      localDate: '2026-03-01',
      previousOffsetMinutes: 120,
      offsetMinutes: -300,
      now: '2026-03-01T06:00:00.000Z',
    })
    expect(result.moved).toBe(true)
    expect(result.next).toBe('2026-03-01T14:00:00.000Z')
  })

  it('keeps the instant when the zone did not change', () => {
    const result = reminderAfterZoneChange({
      cueMinutes: 9 * 60,
      localDate: '2026-03-01',
      previousOffsetMinutes: 120,
      offsetMinutes: 120,
      now: '2026-03-01T06:00:00.000Z',
    })
    expect(result.moved).toBe(false)
    expect(result.next).toBe('2026-03-01T07:00:00.000Z')
  })
})

describe('reminderAlarm (AMB-302 rule 4)', () => {
  it('uses the exact alarm when the capability was granted', () => {
    expect(reminderAlarm({ exactAlarmsGranted: true, at: '2026-03-01T07:00:00.000Z' })).toEqual({
      kind: 'exact',
      at: '2026-03-01T07:00:00.000Z',
      tellsTheUser: false,
    })
  })

  it('falls back to an inexact time and stays silent about it', () => {
    const alarm = reminderAlarm({ exactAlarmsGranted: false, at: '2026-03-01T07:00:00.000Z' })
    expect(alarm.kind).toBe('inexact')
    expect(alarm.at).toBe('2026-03-01T07:00:00.000Z')
    expect(alarm.tellsTheUser).toBe(false)
  })
})
