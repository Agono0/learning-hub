/**
 * The finish-day day boundary (#2593).
 *
 * A completion is an instant; a day is a calendar day where the reader is. The filter compared the
 * instant's own `YYYY-MM-DD` prefix with the day key, which is a UTC question, so the close-out
 * missed everything finished between local midnight and the UTC boundary and counted the previous
 * evening's work instead. These cases pin the boundary at instants where the two answers differ.
 */
import { describe, expect, it } from 'vitest'
import { stampOnDay } from '../src/lib/task-day'

describe('stampOnDay', () => {
  it('puts a late-evening UTC stamp on the next day in Cairo', () => {
    // 01:30 on 5 December in Cairo, still 4 December in UTC.
    const stamp = '2026-12-04T23:30:00.000Z'
    expect(stampOnDay(stamp, '2026-12-05', 'Africa/Cairo')).toBe(true)
    // What the prefix comparison this replaced would have answered.
    expect(stamp.slice(0, 10)).toBe('2026-12-04')
    expect(stampOnDay(stamp, '2026-12-04', 'Africa/Cairo')).toBe(false)
  })

  it('keeps an early-morning UTC stamp on the previous day west of UTC', () => {
    // 18:30 on 4 December in Los Angeles, already 5 December in UTC.
    const stamp = '2026-12-05T02:30:00.000Z'
    expect(stampOnDay(stamp, '2026-12-04', 'America/Los_Angeles')).toBe(true)
    expect(stampOnDay(stamp, '2026-12-05', 'America/Los_Angeles')).toBe(false)
  })

  it('answers the plain case the way the day key reads', () => {
    expect(stampOnDay('2026-03-10T09:00:00.000Z', '2026-03-10', 'UTC')).toBe(true)
    expect(stampOnDay('2026-03-10T23:59:59.999Z', '2026-03-10', 'UTC')).toBe(true)
    expect(stampOnDay('2026-03-11T00:00:00.000Z', '2026-03-10', 'UTC')).toBe(false)
  })

  it('treats a task with no completion stamp as on no day', () => {
    expect(stampOnDay(null, '2026-03-10', 'UTC')).toBe(false)
    expect(stampOnDay(undefined, '2026-03-10', 'UTC')).toBe(false)
    expect(stampOnDay('', '2026-03-10', 'UTC')).toBe(false)
  })
})
