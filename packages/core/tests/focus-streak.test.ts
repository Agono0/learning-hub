import { describe, expect, it } from 'vitest'
import {
  STREAK_MINIMUM,
  WEEKLY_GOAL,
  computeStreak,
  minutesByDay,
  weeklyProgress,
} from '../src/focus/streak'
import type { SessionDay } from '../src/focus/streak'

const day = (localDate: string, focusedMinutes: number): SessionDay => ({
  localDate,
  focusedMinutes,
})

describe('study streak and weekly goal (AMB-903)', () => {
  it('totals several sessions on one local day', () => {
    const totals = minutesByDay([day('2026-12-01', 4), day('2026-12-01', 7), day('2026-12-02', 30)])
    expect(totals.get('2026-12-01')).toBe(11)
    expect(totals.get('2026-12-02')).toBe(30)
  })

  it('applies the minimum length per day', () => {
    expect(STREAK_MINIMUM).toEqual({ default: 10, min: 5, max: 60 })
    const result = computeStreak({
      days: [day('2026-12-01', 9), day('2026-12-02', 10)],
      today: '2026-12-02',
    })
    expect(result.current).toBe(1)
    expect(result.longest).toBe(1)
    const lowered = computeStreak({
      days: [day('2026-12-01', 9), day('2026-12-02', 10)],
      minimumMinutes: 5,
      today: '2026-12-02',
    })
    expect(lowered.current).toBe(2)
  })

  it('lets a scheduled rest day bridge the run without counting as a day', () => {
    const days = [day('2026-11-30', 20), day('2026-12-02', 20)]
    const broken = computeStreak({ days, today: '2026-12-02' })
    expect(broken.longest).toBe(1)
    const rested = computeStreak({ days, restDays: ['2026-12-01'], today: '2026-12-02' })
    expect(rested.longest).toBe(3)
    expect(rested.current).toBe(3)
    expect(rested.plannedRestDays).toEqual([])
  })

  it('resets the current streak after a gap of more than one day and keeps the longest', () => {
    const days = [
      day('2026-11-01', 20),
      day('2026-11-02', 20),
      day('2026-11-03', 20),
      day('2026-11-10', 20),
    ]
    const result = computeStreak({ days, today: '2026-11-20' })
    expect(result.longest).toBe(3)
    expect(result.longestRange).toEqual({ from: '2026-11-01', to: '2026-11-03' })
    expect(result.current).toBe(0)
  })

  it('counts the run that reaches today or yesterday', () => {
    const days = [day('2026-12-01', 20), day('2026-12-02', 20)]
    expect(computeStreak({ days, today: '2026-12-02' }).current).toBe(2)
    expect(computeStreak({ days, today: '2026-12-03' }).current).toBe(2)
    expect(computeStreak({ days, today: '2026-12-05' }).current).toBe(0)
  })

  it('recomputes from the records, so a correction moves the streak', () => {
    const before = computeStreak({ days: [day('2026-12-01', 4)], today: '2026-12-01' })
    expect(before.current).toBe(0)
    const after = computeStreak({ days: [day('2026-12-01', 40)], today: '2026-12-01' })
    expect(after.current).toBe(1)
  })

  it('measures the week against a clamped target', () => {
    expect(WEEKLY_GOAL).toEqual({ min: 60, max: 2_000 })
    const days = [day('2026-12-01', 30), day('2026-12-02', 45), day('2026-12-09', 60)]
    const progress = weeklyProgress({ days, weekStart: '2026-12-01', targetMinutes: 300 })
    expect(progress.minutes).toBe(75)
    expect(progress.remaining).toBe(225)
    expect(weeklyProgress({ days, weekStart: '2026-12-01', targetMinutes: 10 }).target).toBe(60)
    expect(weeklyProgress({ days, weekStart: '2026-12-01', targetMinutes: 9_000 }).target).toBe(
      2_000,
    )
  })
})
