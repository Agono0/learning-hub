import { describe, expect, it } from 'vitest'
import {
  dayNames,
  formatNoteDate,
  isMonthEnd,
  noteDayKey,
  storedInstant,
} from '../src/reading/hijri'

const INSTANT = new Date('2024-03-11T12:00:00Z')

describe('one stored instant, two calendars (VRT-007 rules 1 and 2)', () => {
  it('leaves the stored instant untouched when the display calendar changes', () => {
    const stored = storedInstant(INSTANT)
    formatNoteDate(INSTANT, { calendar: 'hijri', locale: 'ar', timeZone: 'UTC' })
    formatNoteDate(INSTANT, { calendar: 'both', locale: 'en', timeZone: 'Africa/Cairo' })
    expect(storedInstant(INSTANT)).toBe(stored)
    expect(stored).toBe('2024-03-11T12:00:00.000Z')
  })

  it('labels the day in the chosen calendar', () => {
    expect(formatNoteDate(INSTANT, { calendar: 'gregorian', locale: 'en', timeZone: 'UTC' })).toBe(
      'March 11, 2024',
    )
    const hijri = formatNoteDate(INSTANT, { calendar: 'hijri', locale: 'en', timeZone: 'UTC' })
    expect(hijri).toContain('Ramadan')
    expect(hijri).toContain('1445')
  })

  it('shows both calendars when the reader asks for both', () => {
    const shown = formatNoteDate(INSTANT, { calendar: 'both', locale: 'en', timeZone: 'UTC' })
    expect(shown).toContain('1445')
    expect(shown).toContain('2024')
    expect(shown).toContain(' · ')
  })

  it('uses the reader language for the Hijri month name', () => {
    const arabic = formatNoteDate(INSTANT, { calendar: 'hijri', locale: 'ar', timeZone: 'UTC' })
    expect(arabic).toContain('رمضان')
  })

  it('falls back to the Gregorian label when the Hijri display is off rather than showing nothing', () => {
    const shown = formatNoteDate(INSTANT, {
      calendar: 'hijri',
      variant: 'off',
      locale: 'en',
      timeZone: 'UTC',
    })
    expect(shown).toBe('March 11, 2024')
  })
})

describe('the reader timezone decides the day (VRT-007 rule 1)', () => {
  it('dates a late evening note in the day the reader was living in', () => {
    const late = new Date('2026-05-17T21:30:00Z')
    expect(noteDayKey(late, 'UTC')).toBe('2026-05-17')
    expect(noteDayKey(late, 'Africa/Cairo')).toBe('2026-05-18')
  })

  it('carries that day into the label', () => {
    const late = new Date('2026-05-17T21:30:00Z')
    const utc = formatNoteDate(late, { calendar: 'hijri', locale: 'en', timeZone: 'UTC' })
    const cairo = formatNoteDate(late, {
      calendar: 'hijri',
      locale: 'en',
      timeZone: 'Africa/Cairo',
    })
    expect(utc).not.toBe(cairo)
  })
})

describe('boundary days (VRT-007 rule 6)', () => {
  it('finds the last day of a Hijri month and not the day before it', () => {
    expect(isMonthEnd(new Date('2024-04-09T12:00:00Z'), 'UTC')).toBe(true)
    expect(isMonthEnd(new Date('2024-04-08T12:00:00Z'), 'UTC')).toBe(false)
  })

  it('treats the last day of the Hijri year as a month end too', () => {
    expect(isMonthEnd(new Date('2024-06-06T12:00:00Z'), 'UTC')).toBe(true)
  })

  it('reports no boundary when the Hijri display is off', () => {
    expect(isMonthEnd(new Date('2024-04-09T12:00:00Z'), 'UTC', 'off')).toBe(false)
  })
})

describe('day names (VRT-007 rule 4)', () => {
  it('gives seven names in the chosen language, Sunday first', () => {
    const arabic = dayNames('ar')
    const english = dayNames('en')
    expect(arabic).toHaveLength(7)
    expect(arabic[0]).toBe('الأحد')
    expect(english[0]).toBe('Sunday')
  })
})
