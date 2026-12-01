import { describe, expect, it } from 'vitest'
import {
  FALLBACK_LANGUAGE,
  RELATIVE_LABEL_CUTOFF_MS,
  RELATIVE_LABEL_REFRESH_MS,
  compareInstants,
  correctManualDate,
  dateOrder,
  futureDateAllowed,
  hourCycle,
  leapSecondsHandledByApp,
  localStringStorageAllowed,
  makeWallClockIntent,
  normalizeDigits,
  parseTimeInput,
  relativeLabelRefreshMs,
  resolveAmbiguousDate,
  resolveLanguage,
  storageCalendar,
  timeLabelKind,
  usesAsciiDigits,
  weekStartDay,
} from '../src/platform-locale'

describe('time', () => {
  it('stores wall-clock intent, validated (PLAT-280 rule 3)', () => {
    expect(makeWallClockIntent(9, 30, 'Africa/Cairo')).toEqual({
      hour: 9,
      minute: 30,
      setTimezone: 'Africa/Cairo',
    })
    expect(makeWallClockIntent(24, 0, 'Africa/Cairo')).toBeNull()
    expect(makeWallClockIntent(9, 60, 'Africa/Cairo')).toBeNull()
    expect(makeWallClockIntent(-1, 0, 'Africa/Cairo')).toBeNull()
    expect(makeWallClockIntent(9, 0, '')).toBeNull()
  })

  it('never stores local strings and always allows future dates (PLAT-280, PLAT-669)', () => {
    expect(localStringStorageAllowed()).toBe(false)
    expect(futureDateAllowed()).toBe(true)
    expect(leapSecondsHandledByApp()).toBe(false)
  })

  it('sorts instants plainly, future ones included (PLAT-669 rule 2)', () => {
    expect([3, 1, 2].sort(compareInstants)).toEqual([1, 2, 3])
    expect(compareInstants(5, 5)).toBe(0)
  })

  it('switches relative labels to absolute past a week and pauses offscreen timers', () => {
    const now = 10_000_000_000
    expect(timeLabelKind(now - 60_000, now)).toBe('relative')
    expect(timeLabelKind(now - RELATIVE_LABEL_CUTOFF_MS - 1, now)).toBe('absolute')
    expect(timeLabelKind(now + 999_999_999, now)).toBe('relative')
    expect(timeLabelKind(Number.NaN, now)).toBe('absolute')
    expect(relativeLabelRefreshMs(true)).toBe(RELATIVE_LABEL_REFRESH_MS)
    expect(relativeLabelRefreshMs(false)).toBeNull()
  })
})

describe('locale', () => {
  it('lets the override win and falls back to English (PLAT-281 rules 1 and 4)', () => {
    const shipped = ['en', 'ar']
    expect(resolveLanguage('ar-EG', null, shipped)).toBe('ar')
    expect(resolveLanguage('ar-EG', 'en', shipped)).toBe('en')
    expect(resolveLanguage('fr-FR', null, shipped)).toBe(FALLBACK_LANGUAGE)
    expect(resolveLanguage('ar-EG', 'ar', shipped)).toBe('ar')
  })

  it('follows the device region for week start (PLAT-282 rule 2)', () => {
    expect(weekStartDay('EG')).toBe(6)
    expect(weekStartDay('SA')).toBe(6)
    expect(weekStartDay('US')).toBe(0)
    expect(weekStartDay('DE')).toBe(1)
    expect(weekStartDay(null)).toBe(1)
  })

  it('stores in the Gregorian calendar (PLAT-282 rule 1)', () => {
    expect(storageCalendar()).toBe('gregory')
  })

  it('normalizes Arabic-Indic digits before validation (PLAT-283 rule 3)', () => {
    expect(normalizeDigits('١٢٣')).toBe('123')
    expect(normalizeDigits('۴۵۶')).toBe('456')
    expect(normalizeDigits('code-٧')).toBe('code-7')
    expect(normalizeDigits('123')).toBe('123')
  })

  it('keeps codes and identifiers in ASCII digits (PLAT-283 rule 2)', () => {
    expect(usesAsciiDigits('code')).toBe(true)
    expect(usesAsciiDigits('identifier')).toBe(true)
    expect(usesAsciiDigits('count')).toBe(false)
    expect(usesAsciiDigits('duration')).toBe(false)
  })
})

describe('time input', () => {
  it('parses liberal time forms (PLAT-673 rule 1)', () => {
    expect(parseTimeInput('2pm')).toEqual({ hour: 14, minute: 0 })
    expect(parseTimeInput('2:30 pm')).toEqual({ hour: 14, minute: 30 })
    expect(parseTimeInput('14:00')).toEqual({ hour: 14, minute: 0 })
    expect(parseTimeInput('2:00 PM')).toEqual({ hour: 14, minute: 0 })
    expect(parseTimeInput('12am')).toEqual({ hour: 0, minute: 0 })
    expect(parseTimeInput('12pm')).toEqual({ hour: 12, minute: 0 })
    expect(parseTimeInput('9')).toEqual({ hour: 9, minute: 0 })
    expect(parseTimeInput('25:00')).toBeNull()
    expect(parseTimeInput('2:99')).toBeNull()
    expect(parseTimeInput('13pm')).toBeNull()
    expect(parseTimeInput('later')).toBeNull()
  })

  it('follows the locale hour cycle with override (PLAT-673 rule 3)', () => {
    expect(hourCycle(true, null)).toBe('h12')
    expect(hourCycle(false, null)).toBe('h23')
    expect(hourCycle(true, 'h23')).toBe('h23')
  })

  it('resolves ambiguous dates by locale order (PLAT-673 rule 2)', () => {
    expect(resolveAmbiguousDate(3, 4, 'US')).toEqual({ month: 3, day: 4 })
    expect(resolveAmbiguousDate(3, 4, 'EG')).toEqual({ month: 4, day: 3 })
    expect(resolveAmbiguousDate(3, 4, 'DE')).toEqual({ month: 4, day: 3 })
    expect(dateOrder('CN')).toBe('ymd')
    expect(resolveAmbiguousDate(13, 1, 'US')).toBeNull()
  })

  it('corrects invalid manual dates with an explanation flag (PLAT-671 rule 2)', () => {
    expect(correctManualDate(2026, 2, 30)).toEqual({
      year: 2026,
      month: 2,
      day: 28,
      corrected: true,
    })
    expect(correctManualDate(2024, 2, 30)).toEqual({
      year: 2024,
      month: 2,
      day: 29,
      corrected: true,
    })
    expect(correctManualDate(2026, 4, 31)).toEqual({
      year: 2026,
      month: 4,
      day: 30,
      corrected: true,
    })
    expect(correctManualDate(2026, 3, 15)).toEqual({
      year: 2026,
      month: 3,
      day: 15,
      corrected: false,
    })
    expect(correctManualDate(2026, 13, 1)).toBeNull()
    expect(correctManualDate(2026, 1, 0)).toBeNull()
  })
})
