/**
 * The reader's own day (#2586).
 *
 * A day boundary decides whether a notice counts as dismissed, whether a part is overdue, whether a
 * streak continues and which day an assignment is due. Before this module, "today" was a literal
 * zone, the UTC day, or the device's day done by hand, so a reader east or west of the zone the code
 * assumed got the wrong answer for part of every day. These cases pin the two inputs that decide it:
 * the stored zone (falling back to the device's, never a literal) and the stored day-start hour.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { readerDayKey, readerTodayKey, readerZone } from '../src/lib/reader-day'

/** The settings store reads `window.localStorage` and answers the registry default without a window. */
function stubStorage(values: Record<string, unknown>): void {
  ;(globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (key: string) => (key in values ? JSON.stringify(values[key]) : null),
    },
  }
}

afterEach(() => {
  delete (globalThis as unknown as { window?: unknown }).window
})

describe('readerZone', () => {
  it('uses the stored zone when the reader chose one', () => {
    stubStorage({ 'calendar.timezone': 'Pacific/Kiritimati' })
    expect(readerZone()).toBe('Pacific/Kiritimati')
  })

  it('follows the device when the stored value is empty', () => {
    stubStorage({ 'calendar.timezone': '' })
    expect(readerZone()).toBe(new Intl.DateTimeFormat().resolvedOptions().timeZone)
  })

  it('follows the device when the stored value is not an IANA zone', () => {
    stubStorage({ 'calendar.timezone': 'Mars/Olympus_Mons' })
    expect(readerZone()).toBe(new Intl.DateTimeFormat().resolvedOptions().timeZone)
  })
})

describe('readerDayKey', () => {
  it('answers the reader\'s day, not UTC\'s, east of UTC', () => {
    // 12:00 UTC is 02:00 the next day in Kiritimati (UTC+14).
    stubStorage({ 'calendar.timezone': 'Pacific/Kiritimati' })
    expect(readerDayKey(new Date('2026-12-01T12:00:00Z'))).toBe('2026-12-02')
  })

  it('answers the reader\'s day, not UTC\'s, west of UTC', () => {
    // 02:00 UTC is 18:00 the previous day in Los Angeles (UTC-8 in December).
    stubStorage({ 'calendar.timezone': 'America/Los_Angeles' })
    expect(readerDayKey(new Date('2026-12-01T02:00:00Z'))).toBe('2026-11-30')
  })

  it('keeps a night learner on yesterday before the day-start hour', () => {
    stubStorage({ 'calendar.timezone': 'UTC', 'calendar.day-start-hour': 4 })
    expect(readerDayKey(new Date('2026-12-02T01:30:00Z'))).toBe('2026-12-01')
    expect(readerDayKey(new Date('2026-12-02T04:00:00Z'))).toBe('2026-12-02')
  })

  it('ignores a day-start hour outside the range the setting allows', () => {
    stubStorage({ 'calendar.timezone': 'UTC', 'calendar.day-start-hour': 9 })
    expect(readerDayKey(new Date('2026-12-02T01:30:00Z'))).toBe('2026-12-02')
  })

  it('accepts an instant as milliseconds as well as a Date', () => {
    stubStorage({ 'calendar.timezone': 'UTC' })
    expect(readerDayKey(Date.parse('2026-12-01T12:00:00Z'))).toBe('2026-12-01')
  })

  it('readerTodayKey is the day at now', () => {
    stubStorage({ 'calendar.timezone': 'UTC' })
    expect(readerTodayKey()).toBe(readerDayKey(new Date()))
  })
})
