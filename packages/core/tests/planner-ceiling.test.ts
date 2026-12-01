import { describe, expect, it } from 'vitest'
import {
  MAX_ITEMS_PER_DAY,
  ceilingChange,
  checkDay,
  checkPlan,
  fullDays,
  normalizeCeiling,
} from '../src/index'
import type { CeilingDay, PlannerCeiling } from '../src/index'

const day = (date: string, items: number, minutes: number): CeilingDay => ({ date, items, minutes })
const ceiling = (maxItems: number | null, maxMinutes: number | null = null): PlannerCeiling => ({
  maxItems,
  maxMinutes,
})

describe('daily ceiling (PLN-185)', () => {
  it('refuses an item ceiling above the model cap and says the cap', () => {
    const over = normalizeCeiling({ maxItems: MAX_ITEMS_PER_DAY + 1 })
    expect(over.ok).toBe(false)
    if (over.ok) return
    expect(over.error).toContain(String(MAX_ITEMS_PER_DAY))
    expect(normalizeCeiling({ maxItems: MAX_ITEMS_PER_DAY }).ok).toBe(true)
    expect(normalizeCeiling({ maxItems: 0 }).ok).toBe(false)
    expect(normalizeCeiling({ maxItems: 20, maxMinutes: 90 })).toEqual({
      ok: true,
      ceiling: { maxItems: 20, maxMinutes: 90 },
    })
  })

  it('enforces both figures and reports the one that is broken', () => {
    const c = ceiling(10, 60)
    expect(checkDay(day('2026-12-01', 10, 60), c)).toMatchObject({
      verdict: 'at-ceiling',
      full: true,
      overItems: 0,
      overMinutes: 0,
    })
    expect(checkDay(day('2026-12-02', 12, 30), c)).toMatchObject({
      verdict: 'over',
      overItems: 2,
      overMinutes: 0,
      full: false,
    })
    expect(checkDay(day('2026-12-03', 5, 90), c)).toMatchObject({
      verdict: 'over',
      overItems: 0,
      overMinutes: 30,
    })
    expect(checkDay(day('2026-12-04', 4, 20), c).verdict).toBe('within')
  })

  it('treats a null figure as no ceiling on that figure', () => {
    expect(checkDay(day('2026-12-01', 900, 10), ceiling(null, 60)).verdict).toBe('within')
  })

  it('names the full days so the planner can say why nothing else fits', () => {
    const days = [day('2026-12-01', 10, 0), day('2026-12-02', 4, 0), day('2026-12-03', 10, 0)]
    expect(fullDays(days, ceiling(10))).toEqual(['2026-12-01', '2026-12-03'])
  })

  it('flags the days over a lowered ceiling without removing anything', () => {
    const days = [day('2026-12-01', 12, 30), day('2026-12-02', 6, 20)]
    const change = ceilingChange(days, ceiling(20), ceiling(10))
    expect(change.overCeilingDays.map((d) => d.date)).toEqual(['2026-12-01'])
    expect(change.rebalanceOffered).toBe(true)
    expect(change.raised).toBe(false)
    expect(change.message).toContain('Nothing was removed')
    // The days are the caller's; this module never trims them.
    expect(days[0]!.items).toBe(12)
  })

  it('adds nothing when the ceiling is raised', () => {
    const days = [day('2026-12-01', 6, 20)]
    const change = ceilingChange(days, ceiling(10), ceiling(20))
    expect(change.overCeilingDays).toEqual([])
    expect(change.rebalanceOffered).toBe(false)
    expect(change.raised).toBe(true)
    expect(change.message).toContain('Nothing was added')
  })

  it('reports a plan that cannot fit instead of exceeding it', () => {
    const days = [day('2026-12-01', 40, 300), day('2026-12-02', 12, 90)]
    const checks = checkPlan(days, ceiling(30, 120))
    expect(checks.filter((c) => c.verdict === 'over')).toHaveLength(1)
    expect(checks.map((c) => c.overItems)).toEqual([10, 0])
    expect(checks.map((c) => c.overMinutes)).toEqual([180, 0])
  })
})
