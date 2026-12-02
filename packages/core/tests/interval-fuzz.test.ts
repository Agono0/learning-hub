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
  it('gives no jitter under the minimum interval', () => {
    expect(FUZZ_MIN_INTERVAL_DAYS).toBe(3)
    for (const days of [0, 1, 2, 2.4]) {
      for (let r = 1; r <= 20; r++) {
        expect(fuzzInterval(days, 99, r)).toEqual({ intervalDays: days, shiftDays: 0 })
      }
    }
  })

  it('returns the interval unchanged when the toggle is off', () => {
    expect(fuzzInterval(40, 5, 2, false)).toEqual({ intervalDays: 40, shiftDays: 0 })
  })

  it('stays inside the window for every card and review', () => {
    for (const days of [3, 6, 7, 12, 29, 30, 90, 365]) {
      const w = fuzzWindowDays(days)
      for (let card = 1; card <= 40; card++) {
        for (let r = 1; r <= 10; r++) {
          const out = fuzzInterval(days, card, r)
          expect(Math.abs(out.shiftDays)).toBeLessThanOrEqual(w)
          expect(out.intervalDays).toBe(days + out.shiftDays)
          expect(out.intervalDays).toBeGreaterThanOrEqual(1)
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

  it('treats a non-finite interval as no jitter', () => {
    expect(fuzzInterval(Number.NaN, 1, 1)).toEqual({ intervalDays: Number.NaN, shiftDays: 0 })
  })
})
