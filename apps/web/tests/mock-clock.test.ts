import { describe, expect, it } from 'vitest'
import {
  formatMockClock,
  mockClock,
} from '../src/lib/mock-clock'

const T0 = 1_700_000_000_000

// The old screen: seconds = 60 - (elapsedSeconds % 60). At elapsed 0 that is 60. Kept so the boundary is on record.
const oldSeconds = (elapsedSeconds: number) => 60 - (elapsedSeconds % 60)

describe('mock exam clock', () => {
  it('starts at the full limit, never at m:60', () => {
    expect(formatMockClock(mockClock(20, T0, T0))).toBe('20:00')
    expect(formatMockClock(mockClock(20, T0, T0 + 400))).toBe('20:00')
  })

  it('counts down one second at a time and borrows from the minute', () => {
    expect(formatMockClock(mockClock(20, T0, T0 + 1_000))).toBe('19:59')
    expect(formatMockClock(mockClock(20, T0, T0 + 59_000))).toBe('19:01')
    expect(formatMockClock(mockClock(20, T0, T0 + 60_000))).toBe('19:00')
    expect(formatMockClock(mockClock(20, T0, T0 + 61_000))).toBe('18:59')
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
    expect(formatMockClock(mockClock(20, T0, T0 + 20 * 60_000))).toBe('0:00')
    expect(mockClock(20, T0, T0 + 20 * 60_000).over).toBe(true)
    expect(mockClock(20, T0, T0 + 25 * 60_000).over).toBe(true)
    expect(mockClock(20, T0, T0 + 17 * 60_000).low).toBe(false)
    expect(mockClock(20, T0, T0 + 18 * 60_000).low).toBe(true)
  })

  it('a clock that reads before the start is the start, not a negative time', () => {
    expect(formatMockClock(mockClock(20, T0, T0 - 5_000))).toBe('20:00')
  })

  it('the old arithmetic did read 60 at elapsed zero and at every minute roll-over; this one does not', () => {
    for (const s of [0, 60, 120]) {
      expect(oldSeconds(s)).toBe(60)
      expect(mockClock(20, T0, T0 + s * 1000).seconds).toBeLessThan(60)
    }
  })
})
