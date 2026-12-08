import { describe, expect, it } from 'vitest'
import {
  WORRY_DUMP_MIN_CHARS,
  mockClock,
  worryDumpShortfall,
} from '../src/lib/mock-clock'

const T0 = 1_700_000_000_000

/**
 * The clock's two fields, in order. The formatter that used to turn them into `m:ss` here was a
 * second copy of `formatAppElapsed`, which `MockClock.tsx` already renders; these tests are about
 * the arithmetic, so they read the fields.
 */
const fields = (c: ReturnType<typeof mockClock>) => [c.minutes, c.seconds]

describe('mock exam clock', () => {
  it('starts at the full limit, never at m:60', () => {
    expect(fields(mockClock(20, T0, T0))).toEqual([20, 0])
    expect(fields(mockClock(20, T0, T0 + 400))).toEqual([20, 0])
  })

  it('counts down one second at a time and borrows from the minute', () => {
    expect(fields(mockClock(20, T0, T0 + 1_000))).toEqual([19, 59])
    expect(fields(mockClock(20, T0, T0 + 59_000))).toEqual([19, 1])
    expect(fields(mockClock(20, T0, T0 + 60_000))).toEqual([19, 0])
    expect(fields(mockClock(20, T0, T0 + 61_000))).toEqual([18, 59])
  })

  it('never shows a seconds field outside 0-59, at any second of the limit', () => {
    for (let s = 0; s <= 20 * 60 + 5; s++) {
      const c = mockClock(20, T0, T0 + s * 1000)
      expect(c.seconds).toBeGreaterThanOrEqual(0)
      expect(c.seconds).toBeLessThanOrEqual(59)
      expect(c.minutes * 60 + c.seconds).toBe(Math.max(0, 20 * 60 - s))
    }
  })

  it('stops at 0:00, flags the end and the last two minutes', () => {
    expect(fields(mockClock(20, T0, T0 + 20 * 60_000))).toEqual([0, 0])
    expect(mockClock(20, T0, T0 + 20 * 60_000).over).toBe(true)
    expect(mockClock(20, T0, T0 + 25 * 60_000).over).toBe(true)
    expect(mockClock(20, T0, T0 + 17 * 60_000).low).toBe(false)
    expect(mockClock(20, T0, T0 + 18 * 60_000).low).toBe(true)
  })

  it('a clock that reads before the start is the start, not a negative time', () => {
    expect(fields(mockClock(20, T0, T0 - 5_000))).toEqual([20, 0])
  })
})

describe('worry dump gate', () => {
  it('says how many characters are still missing, and zero once there are enough', () => {
    expect(worryDumpShortfall('')).toBe(WORRY_DUMP_MIN_CHARS)
    expect(worryDumpShortfall('   short   ')).toBe(WORRY_DUMP_MIN_CHARS - 5)
    expect(worryDumpShortfall('x'.repeat(WORRY_DUMP_MIN_CHARS))).toBe(0)
  })
})
