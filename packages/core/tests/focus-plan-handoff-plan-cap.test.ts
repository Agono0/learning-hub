/** Reading a long plan on the ambient screen (AMB-1806). */
import { describe, expect, it } from 'vitest'
import {
  MAX_BLOCKS_SHOWN,
  appliesToPlannerPage,
  carousel,
  planLimit,
  remainingText,
  visibleBlocks,
} from '../src/focus/plan-handoff/plan-cap'

const blocks = Array.from({ length: 5 }, (_, index) => ({
  startsAt: `2026-12-02T1${index}:00:00Z`,
}))

describe('AMB-1806 plan cap', () => {
  it('shows at most three blocks and counts the rest', () => {
    const { shown, remaining } = visibleBlocks(blocks, '2026-12-02T09:00:00Z')
    expect(shown).toHaveLength(MAX_BLOCKS_SHOWN)
    expect(remaining).toBe(2)
  })

  it('is a display limit, not a plan limit', () => {
    expect(planLimit()).toBeNull()
  })

  it('says the remaining count in plain words', () => {
    expect(remainingText(2)).toBe('2 more blocks in your plan')
    expect(remainingText(1)).toBe('1 more block in your plan')
    expect(remainingText(0)).toBeNull()
  })

  it('has no carousel and does not cap the planner page', () => {
    expect(carousel()).toBe(false)
    expect(appliesToPlannerPage()).toBe(false)
  })
})
