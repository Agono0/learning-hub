import { describe, expect, it } from 'vitest'
import { computeDailyTarget } from '@learning-hub/core/planner/daily-target'
import { type WeeklyPlan } from '@learning-hub/core/study-plan'
import { dailyTargetView } from '../src/lib/daily-target-view'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/l11b-planner-day'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/l11b-planner-day.ar'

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
    expect(v.title.key).toBe('planner.day.targetRest')
    expect(v.lines).toEqual([])
  })

  it('names the line and the numbers it reads, so the card can translate it', () => {
    const v = dailyTargetView(computeDailyTarget({ ...input, reviewDue: 20 }))
    expect(v.title).toEqual({
      key: 'planner.day.targetTitle',
      params: { total: 60, capacity: 60 },
    })
    expect(v.lines.slice(0, 2)).toEqual([
      { key: 'planner.day.targetLessons', params: { minutes: 50 } },
      { key: 'planner.day.targetReview', params: { minutes: 10 } },
    ])
  })

  it('states why lessons are paused', () => {
    const v = dailyTargetView(computeDailyTarget({ ...input, reviewDue: 400 }))
    expect(v.lines.map((line) => line.key)).toContain('planner.day.targetReviewFills')
  })

  it('names a key both catalogs carry, in both languages', () => {
    // Every state, so a key the view can return is never one the catalogs lack: that is how the card
    // shipped English prose on an Arabic page in the first place.
    const views = [
      dailyTargetView(computeDailyTarget({ ...input, weekday: 3, reviewDue: 0 })),
      dailyTargetView(computeDailyTarget({ ...input, reviewDue: 20 })),
      dailyTargetView(computeDailyTarget({ ...input, reviewDue: 400 })),
      dailyTargetView(computeDailyTarget({ ...input, reviewDue: 0, minutesPerCard: 200 })),
    ]
    const keys = views.flatMap((view) => [view.title.key, ...view.lines.map((line) => line.key)])
    expect(keys.length).toBeGreaterThan(0)
    for (const key of keys) {
      expect(en[key], `en ${key}`).toBeTypeOf('string')
      expect(ar[key], `ar ${key}`).toBeTypeOf('string')
    }
  })
})
