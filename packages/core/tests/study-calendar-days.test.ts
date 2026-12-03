/**
 * Study-calendar day arithmetic: the zone, the day-start hour, and a range of
 * days that a daylight change cannot skip or repeat.
 *
 * The first test is the regression this module exists for. The schedule
 * timeline took its "today" from `new Date().toISOString().slice(0, 10)`, so a
 * Cairo learner at 00:30 was shown yesterday's row as today.
 */
import { describe, expect, it } from 'vitest'
import {
  MAX_CALENDAR_DAYS,
  hhmmOfStudyMinute,
  minuteOfStudyDay,
  studyDayKey,
  studyDayKeys,
} from '../src/study-calendar'

const CAIRO = 'Africa/Cairo'

describe('study day in the learner zone', () => {
  it('is the local day, not the UTC day, just after local midnight', () => {
    // 2026-12-03 00:30 in Cairo (UTC+2) is 2026-12-02 22:30 UTC.
    const at = new Date('2026-12-02T22:30:00.000Z')
    expect(studyDayKey(at, CAIRO)).toBe('2026-12-03')
    expect(at.toISOString().slice(0, 10)).toBe('2026-12-02')
  })

  it('runs west of UTC the other way: today is not already tomorrow', () => {
    // 2026-12-02 20:00 in New York (UTC-5) is 2026-12-03 01:00 UTC.
    const at = new Date('2026-12-03T01:00:00.000Z')
    expect(studyDayKey(at, 'America/New_York')).toBe('2026-12-02')
    expect(at.toISOString().slice(0, 10)).toBe('2026-12-03')
  })

  it('keeps a night learner on the previous day until the day-start hour', () => {
    const at0200 = new Date('2026-12-03T00:00:00.000Z') // 02:00 Cairo
    const at0400 = new Date('2026-12-03T02:00:00.000Z') // 04:00 Cairo
    expect(studyDayKey(at0200, CAIRO, 4)).toBe('2026-12-02')
    expect(studyDayKey(at0400, CAIRO, 4)).toBe('2026-12-03')
  })

  it('clamps a day-start hour the way the settings do, so 9 is not a boundary', () => {
    const at0200 = new Date('2026-12-03T00:00:00.000Z')
    expect(studyDayKey(at0200, CAIRO, 9)).toBe(studyDayKey(at0200, CAIRO, 6))
  })
})

describe('minutes of the study day', () => {
  it('counts from the day-start hour', () => {
    expect(minuteOfStudyDay(new Date('2026-12-03T00:00:00.000Z'), CAIRO, 4)).toBe(22 * 60)
    expect(minuteOfStudyDay(new Date('2026-12-03T03:15:00.000Z'), CAIRO, 4)).toBe(75)
    expect(minuteOfStudyDay(new Date('2026-12-03T02:00:00.000Z'), CAIRO, 4)).toBe(0)
  })

  it('labels a minute with its own wall time', () => {
    expect(hhmmOfStudyMinute(22 * 60, 4)).toBe('02:00')
    expect(hhmmOfStudyMinute(75, 4)).toBe('05:15')
    expect(hhmmOfStudyMinute(600)).toBe('10:00')
    expect(hhmmOfStudyMinute(-60)).toBe('23:00')
  })
})

describe('a range of day keys', () => {
  it('is consecutive across a daylight change', () => {
    // US daylight time starts on 2026-03-08; the keys must not skip or repeat.
    const keys = studyDayKeys('2026-03-06', 6)
    expect(keys).toEqual([
      '2026-03-06',
      '2026-03-07',
      '2026-03-08',
      '2026-03-09',
      '2026-03-10',
      '2026-03-11',
    ])
  })

  it('crosses a month and a year boundary without arithmetic on a millisecond clock', () => {
    expect(studyDayKeys('2026-12-30', 3)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01'])
  })

  it('refuses a count or a key it cannot honour instead of clamping', () => {
    expect(() => studyDayKeys('2026-12-03', 0)).toThrow(RangeError)
    expect(() => studyDayKeys('2026-12-03', MAX_CALENDAR_DAYS + 1)).toThrow(RangeError)
    expect(() => studyDayKeys('2026-12-03', 2.5)).toThrow(RangeError)
    expect(() => studyDayKeys('2026-02-30', 3)).toThrow(RangeError)
    expect(() => studyDayKeys('3 December', 3)).toThrow(RangeError)
  })
})
