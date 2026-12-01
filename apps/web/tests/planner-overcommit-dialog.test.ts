import { describe, expect, it } from 'vitest'
import {
  chosenDay,
  dayCapacity,
  overcommitInputFor,
  overcommitView,
  taskMinutes,
  type PlannerColumn,
} from '../src/lib/overcommit-view'

/** A column with `plannedMinutes` already on it; the capacity is what the day holds in total. */
const column = (day: string, plannedMinutes = 0): PlannerColumn => ({
  day,
  estimatedMs: plannedMinutes * 60_000,
})

const daysFrom = (start: string, count: number, plannedMinutes = 0): PlannerColumn[] =>
  Array.from({ length: count }, (_, i) => {
    const date = new Date(`${start}T12:00:00.000Z`)
    date.setUTCDate(date.getUTCDate() + i)
    return column(date.toISOString().slice(0, 10), plannedMinutes)
  })

describe('overcommit dialog view (PLN-111)', () => {
  it('reads an estimate as whole minutes and treats no estimate as zero', () => {
    expect(taskMinutes(null)).toBe(0)
    expect(taskMinutes(undefined)).toBe(0)
    expect(taskMinutes(0)).toBe(0)
    expect(taskMinutes(60_000)).toBe(1)
    expect(taskMinutes(90_000)).toBe(2)
  })

  it('counts the work already planned into the day as busy time', () => {
    const capacity = dayCapacity(column('2026-12-01', 100), 120)
    expect(capacity.busy).toEqual([{ startMinute: 0, endMinute: 100 }])
    expect(capacity.endMinute).toBe(120)
  })

  it('stays closed when the day still has room', () => {
    const columns = [column('2026-12-01', 0), ...daysFrom('2026-12-02', 3)]
    const view = overcommitView(overcommitInputFor(columns[0], columns, 120, 30), 'Read chapter 4')
    expect(view.open).toBe(false)
  })

  it('opens with the reason and the four actions, in order', () => {
    const columns = [column('2026-12-01', 110), ...daysFrom('2026-12-02', 3)]
    const view = overcommitView(overcommitInputFor(columns[0], columns, 120, 30), 'Read chapter 4')
    expect(view.open).toBe(true)
    expect(view.title).toContain('Read chapter 4')
    expect(view.reason).toContain('needs 30 minutes')
    expect(view.reason).toContain('10 minutes free')
    expect(view.actions.map((a) => a.action)).toEqual([
      'schedule-anyway',
      'next-day',
      'defer',
      'cancel',
    ])
    expect(view.actions.map((a) => a.label)).toEqual([
      'Schedule anyway',
      'Move to the next day with room',
      'Defer to tomorrow',
      'Cancel',
    ])
    for (const action of view.actions) expect(action.message.length).toBeGreaterThan(0)
  })

  it('names the next day that has room and puts the block there', () => {
    const columns = [column('2026-12-01', 120), column('2026-12-02', 120), column('2026-12-03', 0)]
    const input = overcommitInputFor(columns[0], columns, 120, 30)
    const view = overcommitView(input, 'Read chapter 4')
    expect(view.nextDayLine).toContain('2026-12-03')
    expect(chosenDay('next-day', input)).toBe('2026-12-03')
  })

  it('says so when no day in the 31 day limit has room, and disables that choice', () => {
    const columns = [column('2026-12-01', 120), ...daysFrom('2026-12-02', 31, 120)]
    const input = overcommitInputFor(columns[0], columns, 120, 30)
    const view = overcommitView(input, 'Read chapter 4')
    const nextDay = view.actions.find((a) => a.action === 'next-day')!
    expect(nextDay.enabled).toBe(false)
    expect(view.nextDayLine).toContain('31 days')
    expect(chosenDay('next-day', input)).toBeNull()
  })

  it('leaves the task where it is on cancel and moves it to tomorrow on defer', () => {
    const columns = [column('2026-12-01', 120), ...daysFrom('2026-12-02', 3)]
    const input = overcommitInputFor(columns[0], columns, 120, 30)
    expect(chosenDay('cancel', input)).toBeNull()
    expect(chosenDay('defer', input)).toBe('2026-12-02')
    const defer = overcommitView(input, 'Read chapter 4').actions.find((a) => a.action === 'defer')!
    expect(defer.message).toContain('no block')
  })

  it('keeps the block on the same day when the learner schedules anyway', () => {
    const columns = [column('2026-12-01', 120), ...daysFrom('2026-12-02', 3)]
    const input = overcommitInputFor(columns[0], columns, 120, 30)
    expect(chosenDay('schedule-anyway', input)).toBe('2026-12-01')
    const anyway = overcommitView(input, 'Read chapter 4').actions.find(
      (a) => a.action === 'schedule-anyway',
    )!
    expect(anyway.message).toContain('outside your study hours')
  })
})
