import { describe, expect, it } from 'vitest'
import { monthBounds, rollupMonth, type PeriodDay } from '../src/planner'

const day = (date: string, plannedMinutes: number, doneMinutes = 0, sessions = 0): PeriodDay => ({
  date,
  plannedMinutes,
  doneMinutes,
  sessions,
})

describe('month rollup (PLN-154)', () => {
  it('uses calendar boundaries, including February and a leap year', () => {
    expect(monthBounds('2026-12')).toEqual({ from: '2026-12-01', to: '2026-12-31' })
    expect(monthBounds('2026-02').to).toBe('2026-02-28')
    expect(monthBounds('2028-02').to).toBe('2028-02-29')
    expect(() => monthBounds('2026-13')).toThrow(RangeError)
  })

  it('cuts weeks at the month edge so each day is counted once, and the weeks sum to the month', () => {
    // December 2026 starts on a Tuesday; with Monday weeks the first slice is Tue 1 to Sun 6.
    const days = [
      day('2026-12-01', 30),
      day('2026-12-07', 60),
      day('2026-12-31', 45),
      day('2026-11-30', 999),
      day('2027-01-01', 999),
    ]
    const r = rollupMonth('2026-12', 1, days)
    expect(r.weeks[0]).toMatchObject({
      from: '2026-12-01',
      to: '2026-12-06',
      partial: true,
      days: 6,
      plannedMinutes: 30,
    })
    expect(r.weeks[1]).toMatchObject({
      from: '2026-12-07',
      to: '2026-12-13',
      partial: false,
      plannedMinutes: 60,
    })
    expect(r.weeks.at(-1)).toMatchObject({ to: '2026-12-31', partial: true, plannedMinutes: 45 })
    expect(r.plannedMinutes).toBe(135)
    expect(r.weeks.reduce((n, w) => n + w.plannedMinutes, 0)).toBe(r.plannedMinutes)
    expect(r.weeks.reduce((n, w) => n + w.days, 0)).toBe(31)
  })

  it('shows done as not measured when no session was logged, and as a number once one was', () => {
    expect(rollupMonth('2026-12', 1, [day('2026-12-02', 60)]).doneMinutes).toBeNull()
    const r = rollupMonth('2026-12', 1, [day('2026-12-02', 60, 0, 1), day('2026-12-09', 60, 40, 2)])
    expect(r.doneMinutes).toBe(40)
    expect(r.weeks[0]!.doneMinutes).toBe(0)
    expect(r.weeks[1]!.doneMinutes).toBe(40)
  })

  it('a week starting on Saturday slices the same days', () => {
    const r = rollupMonth('2026-12', 6, [])
    expect(r.weeks[0]).toMatchObject({ from: '2026-12-01', to: '2026-12-04' })
    expect(r.weeks.reduce((n, w) => n + w.days, 0)).toBe(31)
  })
})
