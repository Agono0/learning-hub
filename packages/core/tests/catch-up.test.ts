import { describe, expect, it } from 'vitest'
import {
  BACKLOG_WINDOW_DAYS,
  backlogMinutes,
  clearingPlan,
  missedDaysInARow,
  offerAllowed,
} from '../src/planner/catch-up'
import type { CloseOutRecord, DaySnapshot } from '../src/planner/close-out'
import { addDayKeys } from '../src/planning-zones/index'

const today = '2026-12-01' // a Tuesday
const snap = (back: number, planned: number, done: number): DaySnapshot => ({
  dayKey: addDayKeys(today, -back),
  plannedMinutes: planned,
  doneMinutes: done,
  reviewsDone: 0,
})

describe('backlog (PLN-135 rule 1)', () => {
  it('sums unfinished minutes, ignores finished days and today', () => {
    const s = [snap(1, 60, 20), snap(2, 30, 30), snap(3, 45, 0), snap(0, 99, 0)]
    expect(backlogMinutes(s, [], today)).toEqual({ minutes: 85, days: 2, excludedOlder: false })
  })

  it('leaves out days older than 14 and says so', () => {
    const s = [snap(2, 30, 0), snap(BACKLOG_WINDOW_DAYS + 3, 60, 0)]
    expect(backlogMinutes(s, [], today)).toEqual({ minutes: 30, days: 1, excludedOlder: true })
  })

  it('does not count days up to the last closed day, but a skipped day does not settle', () => {
    const s = [snap(1, 30, 0), snap(3, 30, 0), snap(5, 30, 0)]
    const closed: CloseOutRecord[] = [
      { dayKey: addDayKeys(today, -4), status: 'closed', promptId: 'p', at: 'x' },
    ]
    expect(backlogMinutes(s, closed, today).minutes).toBe(60)
    const skipped: CloseOutRecord[] = [
      { dayKey: addDayKeys(today, -4), status: 'skipped', promptId: 'p', at: 'x' },
    ]
    expect(backlogMinutes(s, skipped, today).minutes).toBe(90)
  })
})

describe('clearing plan (rules 2 and 3)', () => {
  const week = [0, 30, 30, 30, 30, 30, 0] // Sun..Sat planned
  it('never adds above the per-day capacity', () => {
    const p = clearingPlan({
      backlogMinutes: 120,
      startDay: '2026-12-02',
      plannedByWeekday: week,
      capacity: 60,
      restDay: 0,
    })
    for (const d of p.firstDays) expect(d.minutes).toBeLessThanOrEqual(30)
    expect(p.firstDays.reduce((a, d) => a + d.minutes, 0)).toBe(120)
    expect(p.studyDays).toBe(4)
    expect(p.clearDate).toBe('2026-12-05') // Wed, Thu, Fri add 30 each; Saturday has 60 spare and takes the last 30
  })

  it('a raised capacity clears sooner', () => {
    const base = {
      backlogMinutes: 300,
      startDay: '2026-12-02',
      plannedByWeekday: week,
      restDay: null,
    }
    const slow = clearingPlan({ ...base, capacity: 45 })
    const fast = clearingPlan({ ...base, capacity: 90 })
    expect(fast.clearDate! < slow.clearDate!).toBe(true)
  })

  it('returns no date when there is never room, and nothing for an empty backlog', () => {
    const full = clearingPlan({
      backlogMinutes: 10,
      startDay: '2026-12-02',
      plannedByWeekday: [60, 60, 60, 60, 60, 60, 60],
      capacity: 60,
      restDay: null,
    })
    expect(full.clearDate).toBeNull()
    expect(
      clearingPlan({
        backlogMinutes: 0,
        startDay: '2026-12-02',
        plannedByWeekday: week,
        capacity: 60,
        restDay: null,
      }).clearDate,
    ).toBeNull()
  })

  it('skips the rest day', () => {
    const p = clearingPlan({
      backlogMinutes: 30,
      startDay: '2026-12-05',
      plannedByWeekday: [0, 0, 0, 0, 0, 0, 0],
      capacity: 30,
      restDay: 6,
    })
    expect(p.clearDate).toBe('2026-12-06') // Saturday the 5th is the rest day
  })
})

describe('missed days and the weekly offer (rule 6)', () => {
  it('counts only planned days with nothing done, stopping at the first day with work or no data', () => {
    expect(
      missedDaysInARow([snap(1, 30, 0), snap(2, 30, 0), snap(3, 30, 0), snap(4, 30, 10)], today),
    ).toBe(3)
    expect(missedDaysInARow([snap(2, 30, 0)], today)).toBe(0) // yesterday has no data
    expect(missedDaysInARow([snap(1, 0, 0)], today)).toBe(0)
  })
  it('offers after 3 missed days, then at most once a week', () => {
    expect(offerAllowed(2, null, today)).toBe(false)
    expect(offerAllowed(3, null, today)).toBe(true)
    expect(offerAllowed(5, addDayKeys(today, -3), today)).toBe(false)
    expect(offerAllowed(5, addDayKeys(today, -7), today)).toBe(true)
  })
})
