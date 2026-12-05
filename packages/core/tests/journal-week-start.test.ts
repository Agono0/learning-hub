import { describe, expect, it } from 'vitest'
import { mondayOf, resolveWeekStart } from '../src/journal/week-start'
import { isRealCalendarDay } from '../src/physio'

/**
 * JRA-302: which seven days make a weekly journal review. The weekly route and the journal page
 * both use `mondayOf`; `resolveWeekStart` is the rule for the `weekStart` query.
 * 2026-11-30 is a Monday.
 */
describe('mondayOf (JRA-302 rule 1)', () => {
  it('finds the Monday of a Wednesday in UTC', () => {
    expect(mondayOf(new Date('2026-12-02T10:00:00Z'), 0)).toBe('2026-11-30')
  })

  it('keeps Monday for a user west of UTC (the Monday is not pushed back into Sunday)', () => {
    // Wednesday 10:00 local at UTC-5 is 15:00 UTC.
    expect(mondayOf(new Date('2026-12-02T15:00:00Z'), 300)).toBe('2026-11-30')
    // Monday 00:30 local at UTC-5 is 05:30 UTC.
    expect(mondayOf(new Date('2026-11-30T05:30:00Z'), 300)).toBe('2026-11-30')
  })

  it('a Sunday at 23:30 local at UTC+2 belongs to the week that started the Monday before', () => {
    // Sunday 2026-11-29 23:30 local at UTC+2 is 21:30 UTC on the Sunday.
    expect(mondayOf(new Date('2026-11-29T21:30:00Z'), -120)).toBe('2026-11-23')
  })

  it('a Monday at 00:30 local at UTC+2 starts the new week', () => {
    // Monday 2026-11-30 00:30 local at UTC+2 is 22:30 UTC on the Sunday.
    expect(mondayOf(new Date('2026-11-29T22:30:00Z'), -120)).toBe('2026-11-30')
  })

  it('a Sunday at 23:30 local at UTC-5 belongs to the week that started the Monday before', () => {
    // Sunday 2026-11-29 23:30 local at UTC-5 is 04:30 UTC on the Monday.
    expect(mondayOf(new Date('2026-11-30T04:30:00Z'), 300)).toBe('2026-11-23')
  })
})

describe('isRealCalendarDay', () => {
  it('accepts a real YYYY-MM-DD day', () => {
    expect(isRealCalendarDay('2026-11-30')).toBe(true)
    expect(isRealCalendarDay('2028-02-29')).toBe(true)
  })

  it('refuses malformed and impossible days', () => {
    for (const s of ['2026-02-30', '2026-13-01', '2026-12-2', '30-11-2026', 'Nov 30', '']) {
      expect(isRealCalendarDay(s)).toBe(false)
    }
  })
})

describe('resolveWeekStart (JRA-302 acceptance)', () => {
  const wed = new Date('2026-12-02T10:00:00Z')

  it('uses this week when the caller sends nothing', () => {
    expect(resolveWeekStart(null, wed, 0)).toEqual({
      ok: true,
      weekStart: '2026-11-30',
      requested: null,
      snapped: false,
    })
    expect(resolveWeekStart('', wed, 0)).toMatchObject({ ok: true, requested: null })
  })

  it('a Monday is accepted as it is', () => {
    expect(resolveWeekStart('2026-11-30', wed, 0)).toEqual({
      ok: true,
      weekStart: '2026-11-30',
      requested: '2026-11-30',
      snapped: false,
    })
  })

  it('a Wednesday is snapped to its Monday, and the result says so', () => {
    expect(resolveWeekStart('2026-12-02', wed, 0)).toEqual({
      ok: true,
      weekStart: '2026-11-30',
      requested: '2026-12-02',
      snapped: true,
    })
  })

  it('a Sunday is snapped to the Monday before it, not the Monday after', () => {
    expect(resolveWeekStart('2026-11-29', wed, 0)).toMatchObject({
      ok: true,
      weekStart: '2026-11-23',
      snapped: true,
    })
  })

  it('a malformed or impossible weekStart is refused, not ignored', () => {
    for (const bad of ['2026-02-30', '2026-12-2', 'soon']) {
      const r = resolveWeekStart(bad, wed, 0)
      expect(r.ok).toBe(false)
    }
  })
})
