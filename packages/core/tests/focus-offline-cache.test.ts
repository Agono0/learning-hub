/** Offline scenes and plan data (spec 08 file 23, AMB-2302). */
import { describe, expect, it } from 'vitest'
import {
  CACHE_BUDGET_MB,
  PLAN_CACHE_DAYS,
  PLAN_STALE_HOURS,
  cachePlan,
  offlineWrite,
  planState,
  sceneFallback,
  withinBudget,
} from '../src/focus/offline/cache'

const HOUR = 3_600_000

describe('the plan cache', () => {
  it('keeps today and tomorrow with the fetch time', () => {
    expect(PLAN_CACHE_DAYS).toBe(2)
    const plan = cachePlan(['2026-12-02', '2026-12-03', '2026-12-04'], 1_000)
    expect(plan.days).toEqual(['2026-12-02', '2026-12-03'])
    expect(plan.fetchedAtMs).toBe(1_000)
  })

  it('marks stale plan with an age note and drops suggestions', () => {
    const plan = cachePlan(['2026-12-02'], 0)
    expect(PLAN_STALE_HOURS).toBe(12)
    expect(planState(plan, 5 * HOUR).stale).toBe(false)
    const stale = planState(plan, 13 * HOUR)
    expect(stale.stale).toBe(true)
    expect(stale.suggestions).toBe(false)
    expect(stale.note).toMatch(/fetched a while ago/)
  })
})

describe('scenes and the budget', () => {
  it('falls back to the gradient and says so once', () => {
    expect(sceneFallback(true, false)).toEqual({ render: 'image', note: null })
    expect(sceneFallback(false, false).render).toBe('gradient')
    expect(sceneFallback(false, true).note).toBeNull()
  })

  it('never grows past 24 MB', () => {
    expect(CACHE_BUDGET_MB).toBe(24)
    expect(withinBudget(24)).toBe(true)
    expect(withinBudget(25)).toBe(false)
  })

  it('queues a scene edit and writes nothing else about the plan', () => {
    expect(offlineWrite('scene-edit')).toBe('queued')
    expect(offlineWrite('plan-edit')).toBe('not-written')
  })
})
