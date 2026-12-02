import { describe, expect, it } from 'vitest'
import {
  EVERY_N_DAYS_RANGE,
  TARGET_RANGE,
  dueDays,
  habitTarget,
  isComplete,
  isDue,
  isPaused,
  mondayFirstWeekday,
  weekStart,
} from '../src/habits/schedule'

describe('habit schedules (AMB-300)', () => {
  it('is due every day for a daily habit', () => {
    expect(isDue({ kind: 'daily' }, '2026-12-01')).toBe(true)
  })

  it('is due only on the chosen weekdays', () => {
    // 2026-12-01 is a Tuesday, which is Monday-first index 1.
    expect(mondayFirstWeekday('2026-12-01')).toBe(1)
    const schedule = { kind: 'weekdays' as const, days: [1, 3] as const }
    expect(isDue(schedule, '2026-12-01')).toBe(true)
    expect(isDue(schedule, '2026-12-02')).toBe(false)
    expect(isDue(schedule, '2026-12-03')).toBe(true)
  })

  it('counts every day as a candidate for a times per week habit', () => {
    expect(isDue({ kind: 'times-per-week', times: 3 }, '2026-12-01')).toBe(true)
    expect(EVERY_N_DAYS_RANGE).toEqual({ min: 2, max: 30 })
  })

  it('is due every N days from the anchor', () => {
    const schedule = { kind: 'every-n-days' as const, every: 3, anchorDate: '2026-12-01' }
    expect(isDue(schedule, '2026-12-01')).toBe(true)
    expect(isDue(schedule, '2026-12-02')).toBe(false)
    expect(isDue(schedule, '2026-12-04')).toBe(true)
    expect(isDue(schedule, '2026-11-30')).toBe(false)
  })

  it('never counts a paused day', () => {
    const pause = { from: '2026-12-05', to: '2026-12-07' }
    expect(isPaused(pause, '2026-12-05')).toBe(true)
    expect(isPaused(pause, '2026-12-07')).toBe(true)
    expect(isPaused(pause, '2026-12-08')).toBe(false)
    expect(isPaused(null, '2026-12-05')).toBe(false)
    const days = dueDays({ kind: 'daily' }, { from: '2026-12-04', to: '2026-12-08', pause })
    expect(days).toEqual(['2026-12-04', '2026-12-08'])
  })

  it('starts the week on the day the locale says', () => {
    expect(weekStart('2026-12-02', 0)).toBe('2026-11-30')
    expect(weekStart('2026-12-02', 6)).toBe('2026-11-29')
  })

  it('clamps a target and treats a habit without one as done on check', () => {
    expect(TARGET_RANGE).toEqual({ min: 1, max: 1_000 })
    expect(habitTarget({ unit: 'minutes', value: 0 })).toEqual({ unit: 'minutes', value: 1 })
    expect(habitTarget({ unit: 'pages', value: 5_000 })).toEqual({ unit: 'pages', value: 1_000 })
    expect(habitTarget(null)).toBeNull()
    expect(isComplete({ checked: true, target: null })).toBe(true)
    expect(isComplete({ checked: false, target: null })).toBe(false)
    expect(isComplete({ checked: false, target: { unit: 'count', value: 3 }, progress: 3 })).toBe(
      true,
    )
    expect(isComplete({ checked: false, target: { unit: 'count', value: 3 }, progress: 2 })).toBe(
      false,
    )
  })
})
