import { describe, expect, it } from 'vitest'
import { computeDailyTarget } from '@learning-hub/core/planner/daily-target'
import { type WeeklyPlan } from '@learning-hub/core/study-plan'
import { dailyTargetView } from '../src/lib/daily-target-view'

const plan: WeeklyPlan = {
  weeks: 1,
  weeklyMinutes: 420,
  restDay: null,
  blocks: [{ day: 1, minutes: 50, courseId: 1, label: 'A' }],
}
const input = { plan, weekday: 1, weeklyMinutes: 420, restDay: null as number | null }

describe('dailyTargetView (PLN-130)', () => {
  it('shows the rest state, not a zero target', () => {
    const v = dailyTargetView(computeDailyTarget({ ...input, weekday: 3, reviewDue: 0 }))
    expect(v.title).toContain('Rest day')
    expect(v.lines).toEqual([])
  })
  it('shows lessons and review minutes', () => {
    const v = dailyTargetView(computeDailyTarget({ ...input, reviewDue: 20 }))
    expect(v.title).toBe('Today: 60 min of 60')
    expect(v.lines.slice(0, 2)).toEqual(['Lessons 50 min', 'Review 10 min'])
  })
  it('states why lessons are paused', () => {
    const v = dailyTargetView(computeDailyTarget({ ...input, reviewDue: 400 }))
    expect(v.lines.join(' ')).toContain('lessons are paused')
  })
})
