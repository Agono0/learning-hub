import { describe, expect, it } from 'vitest'
import {
  dstClockText,
  examOffsetAt,
  offsetLabel,
  quietWindowLength,
  reminderFires,
  resolveWall,
  transitionDayNote,
  zoneTransitions,
  zonedDayLength,
} from '../src/planner/dst'
import { dayKeyInZone } from '../src/time-prefs/zone'

/**
 * Daylight saving (spec 19.18 PLN-276). Real zones through Intl, never a fixed offset and never a
 * mocked clock: a mocked clock cannot see the failure these rules exist for. The two zones are the
 * ones the spec names: Africa/Cairo (clocks move at midnight) and Europe/London (they move at 01:00 UTC).
 */
const CAIRO = 'Africa/Cairo'
const LONDON = 'Europe/London'

describe("the year's transitions (rule 6)", () => {
  it("lists Cairo's two changes in 2026 with their local day and direction", () => {
    const t = zoneTransitions(CAIRO, 2026)
    expect(t.map((x) => [x.localDay, x.direction, x.deltaMinutes])).toEqual([
      ['2026-04-24', 'forward', 60],
      ['2026-10-29', 'back', 60],
    ])
    expect(t[0].at).toBe('2026-04-23T22:00:00.000Z')
    expect(t[0].fromOffsetMinutes).toBe(120)
    expect(t[0].toOffsetMinutes).toBe(180)
  })

  it("lists London's two changes in 2026", () => {
    expect(zoneTransitions(LONDON, 2026).map((x) => [x.localDay, x.direction])).toEqual([
      ['2026-03-29', 'forward'],
      ['2026-10-25', 'back'],
    ])
  })

  it('answers truthfully for a zone that never moves its clocks', () => {
    expect(zoneTransitions('Asia/Tokyo', 2026)).toEqual([])
    expect(zoneTransitions('UTC', 2026)).toEqual([])
  })

  it('finds the note for a transition day and nothing for an ordinary one', () => {
    expect(transitionDayNote(CAIRO, '2026-04-24')?.direction).toBe('forward')
    expect(transitionDayNote(CAIRO, '2026-04-25')).toBeNull()
  })
})

describe('a wall time that does not exist (rule 1)', () => {
  it('fires at the moment the clocks jump, and says so, in Cairo', () => {
    const r = resolveWall(CAIRO, '2026-04-24', 30)
    expect(r.kind).toBe('gap')
    expect(r.instant.toISOString()).toBe('2026-04-23T22:00:00.000Z')
    expect(r.actualMinute).toBe(60)
    expect(r.note).toEqual({ key: 'pln.dst.gap', params: { requested: '0:30', actual: '1:00' } })
  })

  it('does the same in London, where the skipped hour is 01:00 to 02:00', () => {
    const r = resolveWall(LONDON, '2026-03-29', 90)
    expect(r.kind).toBe('gap')
    expect(r.instant.toISOString()).toBe('2026-03-29T01:00:00.000Z')
    expect(r.note?.params).toEqual({ requested: '1:30', actual: '2:00' })
  })

  it('never reports a gap for the minute just before or just after the skipped hour', () => {
    expect(resolveWall(LONDON, '2026-03-29', 59).kind).toBe('exact')
    expect(resolveWall(LONDON, '2026-03-29', 120).kind).toBe('exact')
  })
})

describe('a wall time that happens twice (rule 2)', () => {
  it('fires once, at the first occurrence, in Cairo', () => {
    const r = resolveWall(CAIRO, '2026-10-29', 23 * 60 + 30)
    expect(r.kind).toBe('repeated')
    // First occurrence is still on summer time (UTC+3).
    expect(r.instant.toISOString()).toBe('2026-10-29T20:30:00.000Z')
    expect(r.note).toEqual({ key: 'pln.dst.repeated', params: { time: '23:30' } })
  })

  it('fires once, at the first occurrence, in London', () => {
    const r = resolveWall(LONDON, '2026-10-25', 90)
    expect(r.kind).toBe('repeated')
    expect(r.instant.toISOString()).toBe('2026-10-25T00:30:00.000Z')
  })
})

describe('one fire each across a spring-forward and an autumn-back date (rule 8)', () => {
  const cases: Array<[string, string, number]> = [
    [CAIRO, '2026-04-24', 30],
    [CAIRO, '2026-10-29', 23 * 60 + 30],
    [LONDON, '2026-03-29', 90],
    [LONDON, '2026-10-25', 90],
  ]
  it.each(cases)('%s %s at minute %i fires exactly once', (zone, day, minute) => {
    const fires = reminderFires(zone, day, minute)
    expect(fires).toHaveLength(1)
    expect(Number.isFinite(fires[0].getTime())).toBe(true)
  })

  it('an ordinary day fires at its wall time', () => {
    const [fire] = reminderFires(CAIRO, '2026-12-07', 9 * 60)
    expect(fire.toISOString()).toBe('2026-12-07T07:00:00.000Z')
  })

  it('refuses a minute that is not a minute of a day', () => {
    expect(() => resolveWall(CAIRO, '2026-12-07', 1440)).toThrow(RangeError)
    expect(() => resolveWall(CAIRO, 'tomorrow', 10)).toThrow(RangeError)
  })
})

describe('quiet hours keep their wall-clock edges (rule 3)', () => {
  it('protects an hour more on the night the clocks go back in Cairo, and says so', () => {
    const q = quietWindowLength(CAIRO, '2026-10-29', 22 * 60, 7 * 60)
    expect(q.nominalMinutes).toBe(540)
    expect(q.minutes).toBe(600)
    expect(q.note).toEqual({
      key: 'pln.dst.quietLonger',
      params: { minutes: 600, nominal: 540, delta: 60 },
    })
  })

  it('protects an hour less on the night the clocks go forward in London', () => {
    const q = quietWindowLength(LONDON, '2026-03-28', 22 * 60, 7 * 60)
    expect(q.minutes).toBe(480)
    expect(q.note?.key).toBe('pln.dst.quietShorter')
    expect(q.note?.params.delta).toBe(60)
  })

  it('says nothing on an ordinary night', () => {
    const q = quietWindowLength(CAIRO, '2026-12-07', 22 * 60, 7 * 60)
    expect(q.minutes).toBe(540)
    expect(q.note).toBeNull()
  })

  it('handles a window inside one day', () => {
    expect(quietWindowLength(CAIRO, '2026-12-07', 13 * 60, 15 * 60).minutes).toBe(120)
  })
})

describe('a day that is 23 or 25 hours long still counts once (rule 4)', () => {
  it('measures the length of each transition day and an ordinary day', () => {
    expect(zonedDayLength(CAIRO, '2026-04-23')).toBe(1440)
    expect(zonedDayLength(CAIRO, '2026-04-24')).toBe(1380)
    expect(zonedDayLength(CAIRO, '2026-10-29')).toBe(1500)
    expect(zonedDayLength(LONDON, '2026-03-29')).toBe(1380)
    expect(zonedDayLength(LONDON, '2026-10-25')).toBe(1500)
  })

  it('gives every hour of the 25 hour day the same day key', () => {
    const start = Date.parse('2026-10-24T23:00:00Z')
    const keys = new Set<string>()
    for (let h = 0; h < 25; h++) keys.add(dayKeyInZone(new Date(start + h * 3_600_000), LONDON))
    expect(keys.size).toBe(1)
    expect([...keys][0]).toBe('2026-10-25')
  })
})

describe('an exam shows the offset at its own instant (rule 5)', () => {
  it('differs between midnight and the sitting on a transition day', () => {
    // London, 2026-03-29: midnight is UTC+0, a 10:00 sitting is UTC+1.
    const midnight = examOffsetAt(LONDON, new Date('2026-03-29T00:00:00Z'))
    const sitting = examOffsetAt(LONDON, new Date('2026-03-29T09:00:00Z'))
    expect(midnight.label).toBe('UTC+00:00')
    expect(sitting.label).toBe('UTC+01:00')
    expect(sitting.offsetMinutes).toBe(60)
  })

  it('writes Cairo as UTC+02:00 in winter and UTC+03:00 in summer', () => {
    expect(examOffsetAt(CAIRO, new Date('2026-12-07T10:00:00Z')).label).toBe('UTC+02:00')
    expect(examOffsetAt(CAIRO, new Date('2026-07-07T10:00:00Z')).label).toBe('UTC+03:00')
  })

  it('labels offsets west of UTC and half-hour offsets', () => {
    expect(offsetLabel(300)).toBe('UTC-05:00')
    expect(offsetLabel(-330)).toBe('UTC+05:30')
  })
})

describe('the words', () => {
  it('writes clock text without a leading zero on the hour', () => {
    expect(dstClockText(30)).toBe('0:30')
    expect(dstClockText(23 * 60 + 5)).toBe('23:05')
  })
})
