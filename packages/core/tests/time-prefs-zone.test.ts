import { describe, expect, it } from 'vitest'
import {
  addDaysToDayKey,
  clampDayStartHour,
  dayBoundsInZone,
  dayKeyInZone,
  detectDeviceZone,
  diffDayKeys,
  hhmmInZone,
  instantFromWall,
  isValidZone,
  listZones,
  parseDayKey,
  resolveZone,
  zoneChangePrompt,
  zoneOffsetMinutes,
} from '../src/time-prefs'

const NY = 'America/New_York'

describe('zone validity', () => {
  it('accepts IANA ids and rejects junk', () => {
    expect(isValidZone('Africa/Cairo')).toBe(true)
    expect(isValidZone('UTC')).toBe(true)
    expect(isValidZone('Mars/Olympus')).toBe(false)
    expect(isValidZone('')).toBe(false)
    expect(isValidZone(42)).toBe(false)
    expect(isValidZone('x'.repeat(80))).toBe(false)
  })
  it('falls back to UTC for a missing or stale stored zone', () => {
    expect(resolveZone(undefined)).toBe('UTC')
    expect(resolveZone('Nope/Nowhere')).toBe('UTC')
    expect(resolveZone('Asia/Riyadh')).toBe('Asia/Riyadh')
  })
  it('detects a valid device zone and lists zones including UTC', () => {
    expect(isValidZone(detectDeviceZone())).toBe(true)
    expect(listZones()).toContain('UTC')
  })
})

describe('offsets use the getTimezoneOffset sign', () => {
  it('is positive west of UTC and negative east of it', () => {
    expect(zoneOffsetMinutes(NY, new Date('2026-01-15T12:00:00Z'))).toBe(300)
    expect(zoneOffsetMinutes(NY, new Date('2026-07-15T12:00:00Z'))).toBe(240)
    expect(zoneOffsetMinutes('Asia/Riyadh', new Date('2026-07-15T12:00:00Z'))).toBe(-180)
    expect(zoneOffsetMinutes('UTC', new Date('2026-07-15T12:00:00Z'))).toBeCloseTo(0)
  })
})

describe('day keys', () => {
  it('parses only real calendar dates', () => {
    expect(parseDayKey('2026-02-29')).toBeNull()
    expect(parseDayKey('2028-02-29')).toEqual({ year: 2028, month: 2, day: 29 })
    expect(parseDayKey('2026-13-01')).toBeNull()
    expect(parseDayKey('nope')).toBeNull()
  })
  it('adds and diffs days across month and year ends', () => {
    expect(addDaysToDayKey('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDaysToDayKey('2026-03-01', -1)).toBe('2026-02-28')
    expect(diffDayKeys('2026-01-01', '2027-01-01')).toBe(365)
    expect(() => addDaysToDayKey('bad', 1)).toThrow()
  })
  it('buckets an instant by the wall clock in the zone', () => {
    // 03:30 UTC on the 16th is still the evening of the 15th in New York.
    expect(dayKeyInZone(new Date('2026-01-16T03:30:00Z'), NY)).toBe('2026-01-15')
    expect(dayKeyInZone(new Date('2026-01-16T05:30:00Z'), NY)).toBe('2026-01-16')
  })
  it('honors the day-start hour for night learners', () => {
    const at = new Date('2026-01-16T06:30:00Z') // 01:30 in New York
    expect(dayKeyInZone(at, NY, 0)).toBe('2026-01-16')
    expect(dayKeyInZone(at, NY, 4)).toBe('2026-01-15')
    expect(dayKeyInZone(new Date('2026-01-16T09:30:00Z'), NY, 4)).toBe('2026-01-16')
  })
  it('clamps the day-start hour to 0..6', () => {
    expect(clampDayStartHour(9)).toBe(6)
    expect(clampDayStartHour(-2)).toBe(0)
    expect(clampDayStartHour(3.7)).toBe(3)
    expect(clampDayStartHour('x')).toBe(0)
  })
})

describe('day bounds across daylight changes', () => {
  it('is 24 hours on an ordinary day', () => {
    const b = dayBoundsInZone(new Date('2026-01-15T15:00:00Z'), NY)
    expect(b.dayKey).toBe('2026-01-15')
    expect(b.startIso).toBe('2026-01-15T05:00:00.000Z')
    expect(b.endIso).toBe('2026-01-16T05:00:00.000Z')
    expect(b.lengthMinutes).toBe(1440)
  })
  it('is 23 hours on the spring-forward day', () => {
    const b = dayBoundsInZone(new Date('2026-03-08T18:00:00Z'), NY)
    expect(b.dayKey).toBe('2026-03-08')
    expect(b.lengthMinutes).toBe(1380)
    expect(b.startIso).toBe('2026-03-08T05:00:00.000Z')
    expect(b.endIso).toBe('2026-03-09T04:00:00.000Z')
  })
  it('is 25 hours on the fall-back day', () => {
    const b = dayBoundsInZone(new Date('2026-11-01T18:00:00Z'), NY)
    expect(b.dayKey).toBe('2026-11-01')
    expect(b.lengthMinutes).toBe(1500)
    expect(b.startIso).toBe('2026-11-01T04:00:00.000Z')
    expect(b.endIso).toBe('2026-11-02T05:00:00.000Z')
  })
  it('keeps wall-clock bounds with a 04:00 day start on a daylight day', () => {
    const b = dayBoundsInZone(new Date('2026-03-08T18:00:00Z'), NY, 4)
    expect(b.startIso).toBe('2026-03-08T08:00:00.000Z') // 04:00 EDT, already after the jump
    expect(b.endIso).toBe('2026-03-09T08:00:00.000Z')
    expect(b.lengthMinutes).toBe(1440)
  })
  it('bounds tile the timeline: one day ends where the next starts', () => {
    let at = new Date('2026-03-06T12:00:00Z')
    let prevEnd: string | null = null
    for (let i = 0; i < 6; i++) {
      const b = dayBoundsInZone(at, NY)
      if (prevEnd) expect(b.startIso).toBe(prevEnd)
      prevEnd = b.endIso
      at = new Date(b.endIso)
    }
  })
  it('resolves a wall time in the skipped hour to just after the jump', () => {
    const d = instantFromWall(NY, 2026, 3, 8, 2, 30)
    expect(hhmmInZone(d, NY)).toBe('03:30')
  })
  it('resolves an ambiguous wall time to its first occurrence', () => {
    const d = instantFromWall(NY, 2026, 11, 1, 1, 30)
    expect(d.toISOString()).toBe('2026-11-01T05:30:00.000Z') // EDT, before the clocks fall back
  })
  it('handles a zone without daylight saving the same way every day', () => {
    for (const day of ['2026-03-08', '2026-11-01', '2026-06-01']) {
      const b = dayBoundsInZone(new Date(`${day}T12:00:00Z`), 'Asia/Riyadh')
      expect(b.lengthMinutes).toBe(1440)
    }
  })
})

describe('travel zone prompt', () => {
  const now = new Date('2026-07-15T12:00:00Z')
  it('names both zones and the offset change', () => {
    const p = zoneChangePrompt('Africa/Cairo', 'America/New_York', now)
    expect(p).toEqual({ from: 'Africa/Cairo', to: 'America/New_York', deltaMinutes: -420 })
  })
  it('stays quiet when nothing changed, or either id is invalid', () => {
    expect(zoneChangePrompt('UTC', 'UTC', now)).toBeNull()
    expect(zoneChangePrompt('UTC', 'Bad/Zone', now)).toBeNull()
    expect(zoneChangePrompt('Bad/Zone', 'UTC', now)).toBeNull()
  })
  it('does not nag after a dismissal for the same detected zone', () => {
    expect(zoneChangePrompt('UTC', 'Asia/Riyadh', now, ['Asia/Riyadh'])).toBeNull()
    expect(zoneChangePrompt('UTC', 'Asia/Dubai', now, ['Asia/Riyadh'])).not.toBeNull()
  })
  it('treats an alias with identical rules as no change', () => {
    expect(zoneChangePrompt('Asia/Calcutta', 'Asia/Kolkata', now)).toBeNull()
  })
})
