import { describe, expect, it } from 'vitest'
import { computeDailyTarget, dailyCapacity } from '../src/planner/daily-target'
import type { WeeklyPlan } from '../src/study-plan'

const plan: WeeklyPlan = {
  weeks: 4,
  weeklyMinutes: 360,
  restDay: 0,
  blocks: [
    { day: 1, minutes: 40, courseId: 1, label: 'A' },
    { day: 1, minutes: 20, courseId: 2, label: 'B' },
    { day: 2, minutes: 60, courseId: 1, label: 'A' },
  ],
}
const base = { plan, weeklyMinutes: 360, restDay: 0 as number | null }

describe('computeDailyTarget (PLN-130)', () => {
  it('sums the blocks for today and adds review minutes', () => {
    const t = computeDailyTarget({ ...base, weeklyMinutes: 600, weekday: 1, reviewDue: 20 })
    expect(t).toMatchObject({
      state: 'plan',
      lessonMinutes: 60,
      reviewMinutes: 10,
      totalMinutes: 70,
    })
    expect(t.capacityMinutes).toBe(100)
    expect(t.reason).toBeNull()
  })
  it('never adds up to more than capacity and says why', () => {
    const t = computeDailyTarget({ ...base, weekday: 1, reviewDue: 40 }) // review 20, room 40
    expect(t.totalMinutes).toBeLessThanOrEqual(t.capacityMinutes)
    expect(t).toMatchObject({ lessonMinutes: 40, reviewMinutes: 20, reason: 'trimmed-to-capacity' })
  })
  it('zeroes lessons and states the reason when review alone exceeds capacity', () => {
    const t = computeDailyTarget({ ...base, weekday: 1, reviewDue: 500 })
    expect(t).toMatchObject({
      state: 'review-over-capacity',
      lessonMinutes: 0,
      reviewMinutes: 60,
      reason: 'review-fills-capacity',
    })
  })
  it('shows the rest state on the rest day with nothing due, and ignores template blocks there', () => {
    const t = computeDailyTarget({ ...base, weekday: 0, reviewDue: 0 })
    expect(t.state).toBe('rest')
    expect(t.totalMinutes).toBe(0)
    const noBlocks = computeDailyTarget({ ...base, weekday: 3, reviewDue: 0 })
    expect(noBlocks.state).toBe('rest')
  })
  it('keeps the 30 minute weekly floor and returns identical numbers for identical inputs', () => {
    expect(dailyCapacity(5, null)).toBe(4)
    const a = computeDailyTarget({ ...base, weekday: 2, reviewDue: 8 })
    expect(computeDailyTarget({ ...base, weekday: 2, reviewDue: 8 })).toEqual(a)
  })
})
