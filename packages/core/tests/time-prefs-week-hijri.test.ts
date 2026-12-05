import { describe, expect, it } from 'vitest'
import {
  DEFAULT_WEEKEND,
  defaultWeekStart,
  defaultWeekend,
  dualDateLabel,
  hijriCalendarId,
  hijriDateOf,
  hijriLabel,
  hijriVariantFromLegacy,
  isHijriVariant,
  isCalendarWeekStart,
  isWeekendDay,
  normalizeWeekend,
  recentWeeks,
  startOfWeekKey,
  supportsHijriVariant,
  weekNumberFrom,
  weekWindow,
  weekdayIndex,
  weekdayIdOf,
  weekdayOrder,
  workingDays,
} from '../src/time-prefs'

// 2026-03-04 is a Wednesday.
describe('week windows for each start day (CAL-001)', () => {
  it('knows the weekday of a key', () => {
    expect(weekdayIdOf('2026-03-04')).toBe('wed')
    expect(weekdayIndex('2026-03-08')).toBe(0)
    expect(() => weekdayIndex('2026-02-30')).toThrow()
  })
  it('orders weekday names from each start', () => {
    expect(weekdayOrder('mon')).toEqual(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'])
    expect(weekdayOrder('sat')[0]).toBe('sat')
    expect(weekdayOrder('sun')[6]).toBe('sat')
  })
  it('finds the start of the week for sat, sun and mon', () => {
    expect(startOfWeekKey('2026-03-04', 'mon')).toBe('2026-03-02')
    expect(startOfWeekKey('2026-03-04', 'sun')).toBe('2026-03-01')
    expect(startOfWeekKey('2026-03-04', 'sat')).toBe('2026-02-28')
    // The start day itself is its own week start.
    expect(startOfWeekKey('2026-03-02', 'mon')).toBe('2026-03-02')
    expect(startOfWeekKey('2026-02-28', 'sat')).toBe('2026-02-28')
  })
  it('windows are seven consecutive keys that contain the day', () => {
    for (const start of ['sat', 'sun', 'mon'] as const) {
      const w = weekWindow('2026-03-04', start)
      expect(w).toHaveLength(7)
      expect(w).toContain('2026-03-04')
      expect(weekdayIdOf(w[0]!)).toBe(weekdayOrder(start)[0])
    }
  })
  it('over a month of fixtures every day sits in exactly one window per start', () => {
    for (const start of ['sat', 'sun', 'mon'] as const) {
      const seen = new Map<string, number>()
      for (let d = 1; d <= 31; d++) {
        const key = `2026-03-${String(d).padStart(2, '0')}`
        const first = startOfWeekKey(key, start)
        seen.set(first, (seen.get(first) ?? 0) + 1)
        expect(weekWindow(key, start)).toContain(key)
      }
      // A 31-day month touches 5 or 6 weeks; no window holds more than 7 of its days.
      expect([...seen.values()].every((n) => n <= 7)).toBe(true)
      expect(seen.size).toBeGreaterThanOrEqual(5)
    }
  })
  it('numbers weeks from an anchor and moves boundaries with the start day', () => {
    expect(weekNumberFrom('2026-03-04', '2026-03-04', 'mon')).toBe(0)
    expect(weekNumberFrom('2026-03-04', '2026-03-09', 'mon')).toBe(1)
    expect(weekNumberFrom('2026-03-04', '2026-03-01', 'mon')).toBe(-1)
    // Sunday 03-01 is in the SAME week as Wednesday 03-04 for a Sunday start.
    expect(weekNumberFrom('2026-03-04', '2026-03-01', 'sun')).toBe(0)
  })
  it('lists the last N whole weeks ending with this one', () => {
    const w = recentWeeks('2026-03-04', 'mon', 3)
    expect(w).toEqual([
      { startKey: '2026-02-16', endKey: '2026-02-22' },
      { startKey: '2026-02-23', endKey: '2026-03-01' },
      { startKey: '2026-03-02', endKey: '2026-03-08' },
    ])
    expect(recentWeeks('2026-03-04', 'sat', 1)[0]).toEqual({
      startKey: '2026-02-28',
      endKey: '2026-03-06',
    })
    expect(recentWeeks('2026-03-04', 'mon', 0)).toHaveLength(1)
  })
  it('validates a stored start', () => {
    expect(isCalendarWeekStart('sat')).toBe(true)
    expect(isCalendarWeekStart('fri')).toBe(false)
    expect(isCalendarWeekStart(undefined)).toBe(false)
  })
  it('reads a default from runtime week data without crashing on a junk locale', () => {
    expect(['sat', 'sun', 'mon']).toContain(defaultWeekStart('en-US'))
    expect(defaultWeekStart('not a locale!!')).toBe('mon')
    expect(defaultWeekend('not a locale!!')).toEqual([...DEFAULT_WEEKEND])
  })
})

describe('weekend sets (CAL-002)', () => {
  it('keeps one-day, two-day and three-day weekends', () => {
    expect(normalizeWeekend(['fri'])).toEqual(['fri'])
    expect(normalizeWeekend(['sat', 'fri'])).toEqual(['fri', 'sat'])
    expect(normalizeWeekend(['thu', 'fri', 'sat'])).toEqual(['thu', 'fri', 'sat'])
  })
  it('drops unknown ids and duplicates, and rejects all seven days', () => {
    expect(normalizeWeekend(['fri', 'fri', 'funday', 7])).toEqual(['fri'])
    expect(normalizeWeekend(['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'])).toEqual([
      ...DEFAULT_WEEKEND,
    ])
    expect(normalizeWeekend('sat')).toEqual([...DEFAULT_WEEKEND])
    expect(normalizeWeekend([])).toEqual([])
  })
  it('a Friday and Saturday weekend dims the right days and skips them in rest-day planning', () => {
    const weekend = normalizeWeekend(['fri', 'sat'])
    expect(isWeekendDay('2026-03-06', weekend)).toBe(true) // Friday
    expect(isWeekendDay('2026-03-08', weekend)).toBe(false) // Sunday
    const days = workingDays('2026-03-02', '2026-03-08', weekend)
    expect(days).toEqual(['2026-03-02', '2026-03-03', '2026-03-04', '2026-03-05', '2026-03-08'])
  })
})

describe('Hijri display (CAL-003)', () => {
  it('maps variants to calendar ids and off to nothing', () => {
    expect(hijriCalendarId('umalqura')).toBe('islamic-umalqura')
    expect(hijriCalendarId('civil')).toBe('islamic-civil')
    expect(hijriCalendarId('tbla')).toBe('islamic-tbla')
    expect(hijriCalendarId('off')).toBeNull()
    expect(isHijriVariant('civil')).toBe(true)
    expect(isHijriVariant('lunar')).toBe(false)
  })
  it('migrates the legacy two-value setting', () => {
    expect(hijriVariantFromLegacy('hijri')).toBe('umalqura')
    expect(hijriVariantFromLegacy('gregorian')).toBe('off')
    expect(hijriVariantFromLegacy(undefined)).toBe('off')
  })
  it('returns nothing while off or for a bad key', () => {
    expect(hijriDateOf('2026-03-04', 'off')).toBeNull()
    expect(hijriDateOf('2026-02-30', 'umalqura')).toBeNull()
    expect(hijriLabel('2026-03-04', 'off')).toBeNull()
  })
  it('renders a known Umm al-Qura date', () => {
    if (!supportsHijriVariant('umalqura')) return
    // 1 Ramadan 1447 AH is 2026-02-18 in the Umm al-Qura table (platform ICU data).
    const d = hijriDateOf('2026-02-18', 'umalqura', 'en')
    expect(d).toMatchObject({ year: 1447, month: 9, day: 1 })
    const prev = hijriDateOf('2026-02-17', 'umalqura', 'en')
    expect(prev).toMatchObject({ year: 1447, month: 8 })
    expect(prev!.day).toBeGreaterThanOrEqual(29)
  })
  it('crosses a Hijri month boundary exactly once across a Gregorian month', () => {
    if (!supportsHijriVariant('umalqura')) return
    let changes = 0
    let last = hijriDateOf('2026-03-01', 'umalqura')!.month
    for (let d = 2; d <= 31; d++) {
      const m = hijriDateOf(`2026-03-${String(d).padStart(2, '0')}`, 'umalqura')!.month
      if (m !== last) changes++
      last = m
    }
    expect(changes).toBe(1)
  })
  it('uses the platform month name in Arabic and Latin digits on request', () => {
    if (!supportsHijriVariant('umalqura')) return
    const ar = hijriDateOf('2026-02-18', 'umalqura', 'ar')!
    expect(ar.monthName).toMatch(/[\u0600-\u06FF]/)
    expect(ar.day).toBe(1) // numbers stay machine-readable whatever the display digits
    const latin = hijriLabel('2026-02-18', 'umalqura', 'ar', 'long', 'latn')!
    expect(latin).toMatch(/1447/)
  })
  it('civil and tbla variants render when the runtime has them', () => {
    for (const v of ['civil', 'tbla'] as const) {
      if (!supportsHijriVariant(v)) continue
      expect(hijriDateOf('2026-03-04', v)!.year).toBe(1447)
    }
  })
  it('builds a dual label without touching the Gregorian text', () => {
    const off = dualDateLabel('2026-03-04', 'off', 'en')
    expect(off.hijri).toBeNull()
    expect(off.gregorian).toMatch(/2026/)
    const on = dualDateLabel('2026-03-04', 'umalqura', 'en')
    expect(on.gregorian).toBe(off.gregorian) // toggling display never changes the stored day
  })
})
