/**
 * Dark mode on a schedule (THM-002).
 *
 * The acceptance for the entry is the next-switch line computing correctly
 * across zone changes, so the cases below are all about the same schedule
 * answered in different zones and around the two days a year when wall clock
 * and elapsed time disagree.
 */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_DARK_SCHEDULE,
  isDarkAt,
  isValidSchedule,
  minutesOfDay,
  nextSwitch,
  normalizeSchedule,
  parseClockTime,
  resolveScheduledTheme,
} from '../src/settings/theme-schedule'

const SCHEDULE = { start: '20:00', end: '07:00' }
const CAIRO = 'Africa/Cairo'
const LONDON = 'Europe/London'
const NEW_YORK = 'America/New_York'

describe('parsing the rows', () => {
  it('reads HH:MM and rejects everything else', () => {
    expect(parseClockTime('20:00')).toBe(1200)
    expect(parseClockTime('07:05')).toBe(425)
    expect(parseClockTime('00:00')).toBe(0)
    expect(parseClockTime('24:00')).toBeNull()
    expect(parseClockTime('7:00')).toBeNull()
    expect(parseClockTime('20:60')).toBeNull()
    expect(parseClockTime(1200)).toBeNull()
  })

  it('treats a half-valid schedule as no schedule and falls back to the default', () => {
    expect(isValidSchedule({ start: '20:00', end: 'oops' })).toBe(false)
    expect(isValidSchedule({ start: '20:00', end: '07:00' })).toBe(true)
    expect(normalizeSchedule({ start: '22:30', end: '06:00' })).toEqual({
      start: '22:30',
      end: '06:00',
    })
    expect(normalizeSchedule(null)).toEqual(DEFAULT_DARK_SCHEDULE)
  })
})

describe('inside and outside the window', () => {
  it('wraps midnight: dark at 23:00 and 03:00, light at 12:00 and 19:59', () => {
    const at = (iso: string) => new Date(iso)
    expect(isDarkAt(SCHEDULE, at('2026-12-02T21:00:00+02:00'), CAIRO)).toBe(true) // 21:00 local
    expect(isDarkAt(SCHEDULE, at('2026-12-02T03:00:00+02:00'), CAIRO)).toBe(true)
    expect(isDarkAt(SCHEDULE, at('2026-12-02T12:00:00+02:00'), CAIRO)).toBe(false)
    expect(isDarkAt(SCHEDULE, at('2026-12-02T19:59:00+02:00'), CAIRO)).toBe(false)
    expect(isDarkAt(SCHEDULE, at('2026-12-02T07:00:00+02:00'), CAIRO)).toBe(false) // end is exclusive
  })

  it('reads the same instant differently in two zones, which is the point of the setting', () => {
    const instant = new Date('2026-12-02T19:30:00Z') // 21:30 Cairo, 19:30 London, 14:30 New York
    expect(isDarkAt(SCHEDULE, instant, CAIRO)).toBe(true)
    expect(isDarkAt(SCHEDULE, instant, LONDON)).toBe(false)
    expect(isDarkAt(SCHEDULE, instant, NEW_YORK)).toBe(false)
  })

  it('a zero-length window is never dark', () => {
    expect(
      isDarkAt({ start: '20:00', end: '20:00' }, new Date('2026-12-02T21:00:00+02:00'), CAIRO),
    ).toBe(false)
  })
})

describe('the next switch', () => {
  it('is the coming start while light, and the coming end while dark', () => {
    const daytime = new Date('2026-12-02T12:00:00+02:00')
    expect(minutesOfDay(nextSwitch(SCHEDULE, daytime, CAIRO), CAIRO)).toBe(20 * 60)

    const night = new Date('2026-12-02T23:00:00+02:00')
    expect(minutesOfDay(nextSwitch(SCHEDULE, night, CAIRO), CAIRO)).toBe(7 * 60)
  })

  it('lands on the local boundary in each zone, not on a fixed UTC hour', () => {
    const instant = new Date('2026-12-02T12:00:00Z')
    for (const zone of [CAIRO, LONDON, NEW_YORK]) {
      const next = nextSwitch(SCHEDULE, instant, zone)
      expect(minutesOfDay(next, zone)).toBe(20 * 60)
      expect(next.getTime()).toBeGreaterThan(instant.getTime())
    }
  })

  it('crosses the London fall-back day without drifting an hour', () => {
    // 2026-10-25: BST ends at 02:00 local, so the wall clock repeats 01:00-02:00.
    const beforeDst = new Date('2026-10-24T12:00:00Z')
    const next = nextSwitch(SCHEDULE, beforeDst, LONDON)
    expect(minutesOfDay(next, LONDON)).toBe(20 * 60)
    expect(next.getTime() - beforeDst.getTime()).toBe(7 * 60 * 60 * 1000) // 12:00 BST to 20:00 GMT
  })

  it('crosses the New York spring-forward day without landing in a missing hour', () => {
    // 2027-03-14: EST jumps 02:00 to 03:00 local.
    const beforeJump = new Date('2027-03-14T04:00:00Z') // 23:00 EST on the 13th
    const next = nextSwitch(SCHEDULE, beforeJump, NEW_YORK)
    expect(minutesOfDay(next, NEW_YORK)).toBe(7 * 60)
    expect(next.getTime()).toBeGreaterThan(beforeJump.getTime())
  })

  it('reports the same instant when there is no schedule to switch', () => {
    const at = new Date('2026-12-02T12:00:00+02:00')
    expect(nextSwitch({ start: '20:00', end: '20:00' }, at, CAIRO).getTime()).toBe(at.getTime())
  })
})

describe('a manual override holds until the boundary, then the schedule returns', () => {
  const schedule = SCHEDULE

  it('wins inside the window it was made in', () => {
    const at = new Date('2026-12-02T22:00:00+02:00') // schedule says dark
    const resolved = resolveScheduledTheme(schedule, { mode: 'light', at }, at, CAIRO)
    expect(resolved.dark).toBe(false)
    expect(resolved.overrideHeld).toBe(true)
    expect(minutesOfDay(resolved.nextSwitch, CAIRO)).toBe(7 * 60)
  })

  it('expires at the first boundary after it was made, so the schedule takes over again', () => {
    const override = { mode: 'light' as const, at: new Date('2026-12-02T22:00:00+02:00') }
    // 07:00 the next morning is the boundary that ends the window it was made in.
    const afterBoundary = new Date('2026-12-03T08:00:00+02:00')
    const resolved = resolveScheduledTheme(schedule, override, afterBoundary, CAIRO)
    expect(resolved.overrideHeld).toBe(false)
    expect(resolved.dark).toBe(false) // the schedule says light here too

    const nightAfter = new Date('2026-12-03T21:00:00+02:00')
    const later = resolveScheduledTheme(schedule, override, nightAfter, CAIRO)
    expect(later.overrideHeld).toBe(false)
    expect(later.dark).toBe(true) // the schedule is dark again; the old override did not persist
  })

  it('without an override the schedule alone answers', () => {
    const at = new Date('2026-12-02T22:00:00+02:00')
    const resolved = resolveScheduledTheme(schedule, null, at, CAIRO)
    expect(resolved.dark).toBe(true)
    expect(resolved.overrideHeld).toBe(false)
  })
})
