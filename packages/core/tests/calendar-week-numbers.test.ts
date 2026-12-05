/**
 * CAL-027 week numbering: the numbers follow the chosen week start, the ISO
 * variant is explicit, and invalid days are rejected rather than guessed.
 */
import { describe, expect, it } from 'vitest'
import { weekNumber, type WeekNumbering } from '../src/calendar-week-numbers'
import { isoWeekKey } from '../src/tasks/worklog'

const SUNDAY_START: WeekNumbering = { kind: 'from-week-start', weekStartsOn: 0 }
const MONDAY_START: WeekNumbering = { kind: 'from-week-start', weekStartsOn: 1 }
const ISO: WeekNumbering = { kind: 'iso' }

describe('weekNumber with a week-start setting', () => {
  it('moves the same day to a different number when the week start changes', () => {
    // 2026-01-04 is a Sunday. Sunday-start week 1 is Dec 28 to Jan 3, so Jan 4 opens week 2.
    expect(weekNumber('2026-01-04', SUNDAY_START)).toBe(2)
    // Monday-start week 1 is Dec 29 to Jan 4, so Jan 4 is still week 1.
    expect(weekNumber('2026-01-04', MONDAY_START)).toBe(1)
    expect(weekNumber('2026-01-05', MONDAY_START)).toBe(2)
  })

  it('numbers the week that contains January 1 as week 1 under every start', () => {
    for (const weekStartsOn of [0, 1, 2, 3, 4, 5, 6] as const) {
      const numbering: WeekNumbering = { kind: 'from-week-start', weekStartsOn }
      expect(weekNumber('2026-01-01', numbering)).toBe(1)
    }
  })

  it('keeps every day of one week on one number', () => {
    const days = [
      '2026-06-07',
      '2026-06-08',
      '2026-06-09',
      '2026-06-10',
      '2026-06-11',
      '2026-06-12',
      '2026-06-13',
    ]
    // Monday-start: June 8 to June 14 is one week, so June 7 (Sunday) is the week before.
    const monday = days.slice(1).map((d) => weekNumber(d, MONDAY_START))
    expect(new Set(monday).size).toBe(1)
    expect(weekNumber('2026-06-07', MONDAY_START)).toBe(monday[0]! - 1)
  })

  it('never lets a week straddle two numbers', () => {
    let previous = 0
    let day = '2026-01-01'
    for (let i = 0; i < 365; i++) {
      const n = weekNumber(day, SUNDAY_START)
      expect(n === previous || n === previous + 1 || (previous === 0 && n === 1)).toBe(true)
      previous = n
      const next = new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)
      day = next
    }
  })
})

describe('weekNumber with the ISO variant', () => {
  it('matches the ISO week keys the tracker already uses', () => {
    for (const day of [
      '2026-01-01',
      '2026-01-05',
      '2026-01-04',
      '2025-12-29',
      '2026-12-28',
      '2026-06-15',
    ]) {
      const key = isoWeekKey(day)
      expect(weekNumber(day, ISO)).toBe(Number(key.slice(-2)))
    }
  })

  it('gives 1 to 53 and never 0 or 54', () => {
    let day = '2025-01-01'
    for (let i = 0; i < 730; i++) {
      const n = weekNumber(day, ISO)
      expect(n).toBeGreaterThanOrEqual(1)
      expect(n).toBeLessThanOrEqual(53)
      day = new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)
    }
  })
})

describe('input checks', () => {
  it('rejects malformed and impossible days', () => {
    expect(() => weekNumber('2026-02-30', ISO)).toThrow(RangeError)
    expect(() => weekNumber('5/6/2026', SUNDAY_START)).toThrow(RangeError)
  })
})
