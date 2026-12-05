/**
 * @file apps/web/tests/app-locale.test.ts
 * @description Formatting a moment in the language the screen is actually in (spec 16.30 TZN-001.1).
 *
 * The failure these cases guard against is quiet: `toLocaleString()` with no argument formats in the
 * device's language, so an Arabic screen shows English dates beside Arabic labels and nothing throws.
 * The second failure is louder: an unreadable value prints "Invalid Date" into the page.
 */

import { describe, expect, it } from 'vitest'
import { appLocaleFrom, formatCalendarDay, formatMoment } from '../src/lib/app-locale'

const moment = new Date(Date.UTC(2026, 2, 10, 18, 30))

describe('the app locale is read from the page lang, not guessed', () => {
  it('reads Arabic only when the page says Arabic', () => {
    expect(appLocaleFrom('ar')).toBe('ar')
    expect(appLocaleFrom('en')).toBe('en')
  })

  it('falls back to English for anything else, including nothing at all', () => {
    expect(appLocaleFrom('fr')).toBe('en')
    expect(appLocaleFrom('')).toBe('en')
    expect(appLocaleFrom(null)).toBe('en')
    expect(appLocaleFrom(undefined)).toBe('en')
  })
})

describe('a moment is formatted in the app language', () => {
  it('names the month in the language asked for', () => {
    expect(formatMoment(moment, 'en', 'date', { timeZone: 'UTC' })).toContain('March')
    expect(formatMoment(moment, 'ar', 'date', { timeZone: 'UTC' })).not.toContain('March')
  })

  it('shows a date and a time together for the default kind', () => {
    const both = formatMoment(moment, 'en', 'date-time', { timeZone: 'UTC' })
    expect(both).toContain('March')
    expect(both).toContain(', ')
  })

  it('shows only the clock for a time', () => {
    const time = formatMoment(moment, 'en', 'time', { timeZone: 'UTC' })
    expect(time).not.toContain('March')
  })

  it('keeps the zone it is given instead of the device zone', () => {
    const cairo = formatMoment(moment, 'en', 'time', { timeZone: 'Africa/Cairo' })
    const tokyo = formatMoment(moment, 'en', 'time', { timeZone: 'Asia/Tokyo' })
    expect(cairo).not.toBe(tokyo)
  })
})

describe('an unreadable moment shows nothing, never the word Invalid Date', () => {
  it('answers null for a value that is not a moment', () => {
    expect(formatMoment('not a date', 'en')).toBeNull()
    expect(formatMoment(new Date('nope'), 'en')).toBeNull()
  })

  it('answers null for a missing value', () => {
    expect(formatMoment(null, 'en')).toBeNull()
    expect(formatMoment(undefined, 'en')).toBeNull()
    expect(formatMoment('', 'en')).toBeNull()
  })

  it('accepts an ISO string and a number as well as a Date', () => {
    expect(formatMoment(moment.toISOString(), 'en', 'date', { timeZone: 'UTC' })).toContain('March')
    expect(formatMoment(moment.getTime(), 'en', 'date', { timeZone: 'UTC' })).toContain('March')
  })
})

describe('a screen that already decided its shape gets exactly that shape', () => {
  it('prints a weekday alone, with no date around it', () => {
    const weekday = formatMoment(moment, 'en', 'date', {
      timeZone: 'UTC',
      format: { weekday: 'long', year: undefined, month: undefined, day: undefined },
    })
    expect(weekday).toBe('Tuesday')
  })

  it('prints a clock alone, with no date in front of it', () => {
    const clock = formatMoment(moment, 'en', 'time', {
      timeZone: 'UTC',
      format: { hour: '2-digit', minute: '2-digit' },
    })
    expect(clock).toBe('06:30 PM')
  })

  it('takes a date and a clock in one line when the shape carries both', () => {
    const stamp = formatMoment(moment, 'en', 'date', {
      timeZone: 'UTC',
      format: {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        year: undefined,
      },
    })
    expect(stamp).toBe('Mar 10, 06:30 PM')
  })

  it('names the weekday in Arabic when the page is Arabic', () => {
    const weekday = formatMoment(moment, 'ar', 'date', {
      timeZone: 'UTC',
      format: { weekday: 'long', year: undefined, month: undefined, day: undefined },
    })
    expect(weekday).not.toBe('Tuesday')
  })
})

/**
 * A calendar day is not an instant, and in Arabic it is not a plain number sequence either.
 *
 * `Intl` puts a right-to-left mark (U+200F) after the day and after the month. The marks are
 * invisible, which makes them exactly what a later tidy-up, a lint rule or a "strip control
 * characters" pass deletes. Strip them and the whole `05/12/2026` becomes one left-to-right
 * island: inside the app's RTL paragraph its leftmost group is then the year, so an Arabic reader
 * reads ISO order and sees the wrong date. These cases assert on code points, so the day order
 * cannot drift without CI saying so.
 */
describe('a calendar day keeps the Arabic order and the marks that hold it', () => {
  const RLM = '\u200f'

  it('writes day, mark, month, mark, year for Arabic in Latin digits', () => {
    expect(formatCalendarDay('2026-12-05', 'ar', 'latn')).toBe(`05${RLM}/12${RLM}/2026`)
  })

  it('keeps that order in Arabic-Indic digits', () => {
    expect(formatCalendarDay('2026-12-05', 'ar', 'arab')).toBe(`٠٥${RLM}/١٢${RLM}/٢٠٢٦`)
  })

  it('carries exactly two marks, one after the day and one after the month', () => {
    // The mark sits between the number and the slash that follows it, not around the slash.
    expect(formatCalendarDay('2026-12-05', 'ar', 'latn').split(RLM)).toEqual(['05', '/12', '/2026'])
  })

  it('leaves English alone: same day, no marks', () => {
    const english = formatCalendarDay('2026-12-05', 'en', 'latn')
    expect(english).toBe('Dec 5, 2026')
    expect(english).not.toContain(RLM)
  })

  it('reads the key in UTC, so a reader west of UTC keeps the day the key names', () => {
    expect(formatCalendarDay('2026-12-05', 'en', 'latn')).toBe('Dec 5, 2026')
    expect(formatCalendarDay('2026-12-05T00:00:00Z', 'en', 'latn')).toBe('Dec 5, 2026')
    expect(formatCalendarDay(null, 'en', 'latn')).toBe('')
  })
})
