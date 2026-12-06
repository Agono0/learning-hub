/**
 * The one local-day builder (#2905).
 *
 * The four web copies it replaces each decided "today" differently: three read the device's calendar
 * fields, and the metrics one added `offsetDays * 86_400_000` to the instant, which is a 24-hour
 * slice rather than a calendar day. The zone here is `America/New_York`, which springs forward on
 * 2026-03-08 at 02:00 local, so a slice count and a calendar step disagree in the first hour of the
 * days after it.
 */
import { describe, expect, it } from 'vitest'
import { localDayKey } from '../src/time-prefs/zone'

const ZONE = 'America/New_York'
/** 2026-03-10 00:30 EDT, two days after the change on 8 March at 02:00. */
const AT = new Date('2026-03-10T04:30:00Z')

describe('localDayKey', () => {
  it('reads the day in the zone it is given, not the day in UTC', () => {
    // 2026-12-04 23:30 in New York is already 2026-12-05 in UTC.
    expect(localDayKey(new Date('2026-12-05T04:30:00Z'), ZONE)).toBe('2026-12-04')
    expect(localDayKey(new Date('2026-12-05T04:30:00Z'), 'UTC')).toBe('2026-12-05')
  })

  it('defaults to the zone this runtime reports', () => {
    const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone
    expect(localDayKey(AT)).toBe(localDayKey(AT, deviceZone))
  })

  it('takes an instant in milliseconds as well as a Date', () => {
    expect(localDayKey(AT.getTime(), ZONE)).toBe('2026-03-10')
  })

  it('steps in calendar days, so six back across a spring-forward is still six', () => {
    expect(localDayKey(AT, ZONE, -6)).toBe('2026-03-04')
    // What a 24-hour slice produced at the same instant: 23:30 on 3 March, a day early.
    expect(localDayKey(new Date(AT.getTime() - 6 * 86_400_000), ZONE)).toBe('2026-03-03')
  })

  it('steps forward as well as back, across a month and a year boundary', () => {
    expect(localDayKey(new Date('2026-12-31T12:00:00Z'), 'UTC', 1)).toBe('2027-01-01')
    expect(localDayKey(new Date('2026-01-01T12:00:00Z'), 'UTC', -1)).toBe('2025-12-31')
  })

  it('gives the same key for an offset of zero as for no offset at all', () => {
    expect(localDayKey(AT, ZONE, 0)).toBe(localDayKey(AT, ZONE))
  })
})
