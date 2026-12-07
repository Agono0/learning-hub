import { describe, expect, it } from 'vitest'
import {
  FUZZ_MIN_INTERVAL_DAYS,
  fnv1a32,
  fuzzInterval,
  fuzzSeed,
  fuzzWindowDays,
} from '../src/deck-options/interval-fuzz'

describe('fuzzWindowDays (SCH-004.1)', () => {
  it('uses a one-day window under a week, 15% from a week, 5% from a month', () => {
    expect(fuzzWindowDays(3)).toBe(1)
    expect(fuzzWindowDays(6)).toBe(1)
    expect(fuzzWindowDays(7)).toBe(1)
    expect(fuzzWindowDays(20)).toBe(3)
    expect(fuzzWindowDays(29)).toBe(4)
    expect(fuzzWindowDays(30)).toBe(2)
    expect(fuzzWindowDays(100)).toBe(5)
  })
})

describe('fnv1a32 and fuzzSeed', () => {
  it('matches the FNV-1a reference value for a known string', () => {
    expect(fnv1a32('')).toBe(0x811c9dc5)
    expect(fnv1a32('a')).toBe(0xe40c292c)
  })

  it('depends on the card id and the review count', () => {
    expect(fuzzSeed(7, 3)).toBe(fuzzSeed(7, 3))
    expect(fuzzSeed(7, 3)).not.toBe(fuzzSeed(7, 4))
    expect(fuzzSeed(7, 3)).not.toBe(fuzzSeed(8, 3))
  })
})

describe('fuzzInterval (SCH-004.1)', () => {
  it('gives no jitter under the minimum interval, and returns whole days', () => {
    expect(FUZZ_MIN_INTERVAL_DAYS).toBe(3)
    for (const days of [0, 1, 2]) {
      for (let r = 1; r <= 20; r++) {
        expect(fuzzInterval(days, 99, r)).toEqual({ intervalDays: days, shiftDays: 0 })
      }
    }
    for (let r = 1; r <= 20; r++) {
      expect(fuzzInterval(2.4, 99, r)).toEqual({ intervalDays: 2, shiftDays: 0 })
    }
  })

  it('never moves a 3-day interval below the floor', () => {
    const seen = new Set<number>()
    for (const days of [3, 3.4]) {
      for (let card = 1; card <= 300; card++) {
        for (let r = 1; r <= 10; r++) {
          const out = fuzzInterval(days, card, r)
          expect(out.intervalDays).toBeGreaterThanOrEqual(FUZZ_MIN_INTERVAL_DAYS)
          expect([3, 4]).toContain(out.intervalDays)
          seen.add(out.intervalDays)
        }
      }
    }
    expect([...seen].sort()).toEqual([3, 4])
  })

  it('rounds a sub-3 fraction that reaches 3 before deciding on jitter', () => {
    for (let card = 1; card <= 50; card++) {
      const out = fuzzInterval(2.6, card, 1)
      expect([3, 4]).toContain(out.intervalDays)
      expect(out.intervalDays - 3).toBe(out.shiftDays)
    }
  })

  it('returns the interval unchanged when the toggle is off, fractions included', () => {
    expect(fuzzInterval(40, 5, 2, false)).toEqual({ intervalDays: 40, shiftDays: 0 })
    expect(fuzzInterval(2.4, 5, 2, false)).toEqual({ intervalDays: 2.4, shiftDays: 0 })
  })

  it('stays inside the window for every card and review', () => {
    for (const days of [3, 6, 7, 12, 29, 30, 90, 365]) {
      const w = fuzzWindowDays(days)
      for (let card = 1; card <= 40; card++) {
        for (let r = 1; r <= 10; r++) {
          const out = fuzzInterval(days, card, r)
          expect(Math.abs(out.shiftDays)).toBeLessThanOrEqual(w)
          expect(out.intervalDays).toBe(days + out.shiftDays)
          expect(out.intervalDays).toBeGreaterThanOrEqual(FUZZ_MIN_INTERVAL_DAYS)
        }
      }
    }
  })

  it('reproduces the same schedule for the same card and review log (replay)', () => {
    const log = [
      { card: 11, review: 1, days: 4 },
      { card: 11, review: 2, days: 9 },
      { card: 11, review: 3, days: 31 },
    ]
    const first = log.map((e) => fuzzInterval(e.days, e.card, e.review))
    const second = log.map((e) => fuzzInterval(e.days, e.card, e.review))
    expect(second).toEqual(first)
  })

  it('spreads cards learned together over more than one day', () => {
    const results = new Set<number>()
    for (let card = 1; card <= 200; card++) results.add(fuzzInterval(30, card, 1).intervalDays)
    expect(results.size).toBeGreaterThan(1)
    expect(Math.min(...results)).toBeGreaterThanOrEqual(30 - fuzzWindowDays(30))
    expect(Math.max(...results)).toBeLessThanOrEqual(30 + fuzzWindowDays(30))
  })

  it('rounds a fractional interval to whole days before fuzzing', () => {
    const out = fuzzInterval(10.6, 3, 1)
    expect(Number.isInteger(out.intervalDays)).toBe(true)
    expect(out.intervalDays).toBe(11 + out.shiftDays)
  })

  it('schedules a non-finite interval at the floor instead of passing NaN on', () => {
    // This assertion used to pin NaN in, NaN out under the name "treats a non-finite interval as no
    // jitter". A scheduling interval of NaN is not a date, and the name said the function decided
    // something it did not.
    const atFloor = { intervalDays: FUZZ_MIN_INTERVAL_DAYS, shiftDays: 0 }
    expect(fuzzInterval(Number.NaN, 1, 1)).toEqual(atFloor)
    expect(fuzzInterval(Number.POSITIVE_INFINITY, 1, 1)).toEqual(atFloor)
    // Fuzz off returns the interval untouched, but a non-finite one is not an interval to keep.
    expect(fuzzInterval(Number.NaN, 1, 1, false)).toEqual(atFloor)
  })
})
