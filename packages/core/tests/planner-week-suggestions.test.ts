import { describe, expect, it } from 'vitest'
import {
  dismissalKey,
  weekSuggestionCandidates,
  weekSuggestions,
  type WeekDayFigures,
} from '../src/planner'

const week = (f: (i: number) => Partial<WeekDayFigures>): WeekDayFigures[] =>
  Array.from({ length: 7 }, (_, i) => ({
    date: `2026-11-${String(23 + i).padStart(2, '0')}`,
    plannedMinutes: 0,
    doneMinutes: 0,
    availableMinutes: null,
    ...f(i),
  }))

describe('week suggestions (PLN-153)', () => {
  it('a week that trips nothing has no suggestion', () => {
    const d = week((i) =>
      i < 5 ? { plannedMinutes: 60, doneMinutes: 60, availableMinutes: 120 } : {},
    )
    expect(weekSuggestions('2026-11-23', d)).toEqual([])
  })

  it('capacity overrun on two days gives the capacity suggestion with its figure', () => {
    const d = week((i) =>
      i < 2 ? { plannedMinutes: 150, doneMinutes: 150, availableMinutes: 120 } : {},
    )
    const s = weekSuggestions('2026-11-23', d)
    expect(s).toHaveLength(1)
    expect(s[0]).toMatchObject({
      rule: 'capacity',
      figure: { days: 2, overByMinutes: 60 },
      action: 'open-settings',
    })
  })

  it('one overrun day is not repeated, and an unmeasured day never trips the rule', () => {
    expect(
      weekSuggestionCandidates(
        week((i) => (i === 0 ? { plannedMinutes: 300, availableMinutes: 60 } : {})),
      ),
    ).toEqual([])
    expect(
      weekSuggestionCandidates(week(() => ({ plannedMinutes: 300 }))).some(
        (s) => s.rule === 'capacity',
      ),
    ).toBe(false)
  })

  it('shorter sessions need three planned days and under 70% done, and extra time does not offset a missed day', () => {
    const few = week((i) => (i < 2 ? { plannedMinutes: 60, doneMinutes: 0 } : {}))
    expect(weekSuggestionCandidates(few)).toEqual([])
    const d = week((i) => (i < 3 ? { plannedMinutes: 60, doneMinutes: i === 0 ? 200 : 10 } : {}))
    const s = weekSuggestionCandidates(d)
    expect(s[0]).toMatchObject({
      rule: 'shorter',
      figure: { plannedMinutes: 180, doneMinutes: 80 },
    })
  })

  it('no rest day appears only when all seven days had planned or done time', () => {
    expect(
      weekSuggestionCandidates(week(() => ({ plannedMinutes: 30, doneMinutes: 30 })))[0]!.rule,
    ).toBe('no-rest')
    expect(
      weekSuggestionCandidates(week((i) => (i < 6 ? { plannedMinutes: 30, doneMinutes: 30 } : {}))),
    ).toEqual([])
  })

  it('orders by the size of the gap, keeps at most three, and honours the dismissals of that week only', () => {
    const d = week(() => ({ plannedMinutes: 100, doneMinutes: 10, availableMinutes: 50 }))
    const all = weekSuggestions('2026-11-23', d)
    expect(all.map((s) => s.rule)).toEqual(['capacity', 'shorter', 'no-rest'])
    expect(all[0]!.gap).toBeGreaterThanOrEqual(all[1]!.gap)
    const dismissed = new Set([dismissalKey('2026-11-23', 'capacity')])
    expect(weekSuggestions('2026-11-23', d, dismissed).map((s) => s.rule)).toEqual([
      'shorter',
      'no-rest',
    ])
    expect(weekSuggestions('2026-11-30', d, dismissed)).toHaveLength(3)
  })

  it('never carries wording: only numbers and fixed ids', () => {
    const d = week(() => ({ plannedMinutes: 100, doneMinutes: 10, availableMinutes: 50 }))
    for (const s of weekSuggestions('2026-11-23', d)) {
      expect(Object.values(s.figure).every((v) => typeof v === 'number')).toBe(true)
      expect(JSON.stringify(s)).not.toMatch(/streak|rank|league/i)
    }
  })
})
