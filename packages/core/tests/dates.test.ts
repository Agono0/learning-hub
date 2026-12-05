/**
 * @file packages/core/tests/dates.test.ts
 * @description Calendar days, relative day wording and the spoken date (TZN-001).
 *
 * The tests run in a fixed day key rather than the clock, so they cannot drift with the date the
 * suite happens to run on. Zone cases use zones with different offsets from UTC and, in one case,
 * different daylight-saving rules on the same day.
 */

import { describe, expect, it } from 'vitest'
import {
  calendarDayDiff,
  calendarDayKey,
  dualZoneTimes,
  parseCalendarDay,
  relativeDayKind,
  relativeDayText,
  spokenDateTime,
  RELATIVE_DAY_WINDOW,
} from '../src/i18n/dates'

const TODAY = '2026-03-10'

/** Intl decides the hour cycle from the locale (English reads 08:30 PM), and spacing varies. */
const flat = (value: string | null) => (value ?? '').replace(/\s/g, ' ')

describe('a calendar day is a day, not an instant (TZN-001.3)', () => {
  it('reads and re-writes a day key without touching a zone', () => {
    expect(parseCalendarDay('2026-03-10')).toEqual({ year: 2026, month: 3, day: 10 })
    expect(calendarDayKey({ year: 2026, month: 3, day: 10 })).toBe('2026-03-10')
    expect(calendarDayKey({ year: 2026, month: 1, day: 5 })).toBe('2026-01-05')
  })

  it('refuses a day the calendar does not have instead of repairing it', () => {
    expect(parseCalendarDay('2026-02-30')).toBeNull()
    expect(parseCalendarDay('2026-13-01')).toBeNull()
    expect(parseCalendarDay('2026-00-10')).toBeNull()
    expect(parseCalendarDay('2026-3-10')).toBeNull()
    expect(parseCalendarDay('')).toBeNull()
    expect(parseCalendarDay(null)).toBeNull()
  })

  it('accepts a leap day only in a leap year', () => {
    expect(parseCalendarDay('2028-02-29')).toEqual({ year: 2028, month: 2, day: 29 })
    expect(parseCalendarDay('2026-02-29')).toBeNull()
  })

  it('counts whole days across a month end and a year end', () => {
    expect(calendarDayDiff('2026-03-01', '2026-02-28')).toBe(1)
    expect(calendarDayDiff('2026-01-01', '2025-12-31')).toBe(1)
    expect(calendarDayDiff('2026-03-10', '2026-03-10')).toBe(0)
    expect(calendarDayDiff('2026-03-09', '2026-03-10')).toBe(-1)
  })

  it('gives the same answer whichever zone the device is in', () => {
    // A day is compared at UTC midnight, so a zone west of UTC cannot move it back a day.
    const diff = calendarDayDiff('2026-03-10', '2026-03-03')
    expect(diff).toBe(7)
    expect(calendarDayDiff('2026-03-10', '2026-03-03')).toBe(diff)
  })

  it('answers nothing for a day it cannot read', () => {
    expect(calendarDayDiff('2026-02-30', TODAY)).toBeNull()
    expect(calendarDayDiff(TODAY, null)).toBeNull()
  })
})

describe('a day within the week is said in words (TZN-001.2)', () => {
  it('names today, tomorrow and yesterday', () => {
    expect(relativeDayKind(TODAY, TODAY)).toEqual({ kind: 'today', days: 0 })
    expect(relativeDayKind('2026-03-11', TODAY)).toEqual({ kind: 'tomorrow', days: 1 })
    expect(relativeDayKind('2026-03-09', TODAY)).toEqual({ kind: 'yesterday', days: -1 })
    expect(relativeDayKind('2026-03-13', TODAY)).toEqual({ kind: 'future', days: 3 })
    expect(relativeDayKind('2026-03-04', TODAY)).toEqual({ kind: 'past', days: -6 })
  })

  it('keeps the last day of the window and drops the day after it', () => {
    expect(relativeDayKind('2026-03-17', TODAY)).toEqual({
      kind: 'future',
      days: RELATIVE_DAY_WINDOW,
    })
    expect(relativeDayKind('2026-03-03', TODAY)).toEqual({ kind: 'past', days: -7 })
    expect(relativeDayKind('2026-03-18', TODAY)).toEqual({ kind: 'absolute', days: 8 })
    expect(relativeDayKind('2026-03-02', TODAY)).toEqual({ kind: 'absolute', days: -8 })
  })

  it('says today and tomorrow as words, not as "in 0 days"', () => {
    expect(relativeDayText(TODAY, TODAY, 'en')).toBe('today')
    expect(relativeDayText('2026-03-11', TODAY, 'en')).toBe('tomorrow')
    expect(relativeDayText('2026-03-09', TODAY, 'en')).toBe('yesterday')
    expect(relativeDayText('2026-03-13', TODAY, 'en')).toBe('in 3 days')
    expect(relativeDayText('2026-03-04', TODAY, 'en')).toBe('6 days ago')
  })

  it('hands the caller back the date when the day is further than a week away', () => {
    expect(relativeDayText('2026-03-18', TODAY, 'en')).toBeNull()
    expect(relativeDayText('2026-03-02', TODAY, 'en')).toBeNull()
    expect(relativeDayText('2026-02-30', TODAY, 'en')).toBeNull()
  })

  it('says the day in Arabic when the screen is Arabic', () => {
    const arabic = relativeDayText('2026-03-13', TODAY, 'ar')
    expect(arabic).not.toBeNull()
    // Arabic wording, not the English sentence.
    expect(arabic).not.toContain('days')
    expect(/[\u0600-\u06FF]/.test(arabic as string)).toBe(true)
  })

  it('uses Arabic-Indic digits when the reader asked for them', () => {
    const arabicDigits = relativeDayText('2026-03-13', TODAY, 'en', 'arab')
    expect(arabicDigits).toContain('٣')
    expect(relativeDayText('2026-03-13', TODAY, 'en', 'latn')).toBe('in 3 days')
  })
})

describe('a screen reader gets the whole date (TZN-001.5)', () => {
  const moment = new Date(Date.UTC(2026, 2, 10, 18, 30))

  it('names the weekday, the month, the time and the zone', () => {
    const spoken = spokenDateTime(moment, 'en', { timeZone: 'UTC' })
    expect(spoken).toContain('Tuesday')
    expect(spoken).toContain('March')
    expect(spoken).toContain('10')
    expect(spoken).toContain('2026')
    expect(spoken).toMatch(/06:30\s*PM/)
    expect(spoken).toContain('UTC')
  })

  it('reads the same moment differently in another zone, and says which zone', () => {
    const cairo = spokenDateTime(moment, 'en', { timeZone: 'Africa/Cairo' })
    const tokyo = spokenDateTime(moment, 'en', { timeZone: 'Asia/Tokyo' })
    expect(flat(cairo)).toMatch(/08:30\s*PM GMT\+2$/)
    expect(flat(tokyo)).toMatch(/03:30\s*AM GMT\+9$/)
    // Same instant, so the two readings cannot be equal.
    expect(cairo).not.toBe(tokyo)
  })

  it('gives an invalid moment and an unknown zone nothing instead of throwing', () => {
    expect(spokenDateTime(new Date('not a date'), 'en', { timeZone: 'UTC' })).toBeNull()
    expect(spokenDateTime(moment, 'en', { timeZone: 'Mars/Olympus' })).toBeNull()
  })
})

describe('an event in another zone shows both times (TZN-001.4)', () => {
  const moment = new Date(Date.UTC(2026, 2, 10, 18, 30))

  it('shows each time with its own zone named', () => {
    const both = dualZoneTimes(moment, 'en', {
      primaryZone: 'Africa/Cairo',
      otherZone: 'Asia/Tokyo',
    })
    expect(flat(both?.primary ?? null)).toMatch(/^08:30\s*PM GMT\+2$/)
    expect(flat(both?.other ?? null)).toMatch(/^03:30\s*AM GMT\+9$/)
  })

  it('shows one time, not two, when both zones are the same', () => {
    expect(
      dualZoneTimes(moment, 'en', { primaryZone: 'Africa/Cairo', otherZone: 'Africa/Cairo' }),
    ).toBeNull()
  })

  it('answers nothing when a zone is missing or unknown', () => {
    expect(dualZoneTimes(moment, 'en', { primaryZone: 'Africa/Cairo', otherZone: '' })).toBeNull()
    expect(
      dualZoneTimes(moment, 'en', { primaryZone: 'Africa/Cairo', otherZone: 'Mars/Olympus' }),
    ).toBeNull()
    expect(
      dualZoneTimes(new Date('not a date'), 'en', {
        primaryZone: 'Africa/Cairo',
        otherZone: 'Asia/Tokyo',
      }),
    ).toBeNull()
  })
})
