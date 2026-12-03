/** What the ambient screen reads from the plan (AMB-1800). */
import { describe, expect, it } from 'vitest'
import {
  PLAN_REFRESH_MINUTES,
  READ_FIELDS,
  blockView,
  isCurrent,
  nextBlockArea,
  readsLocally,
} from '../src/focus/plan-handoff/ambient-read'

const block = (over: Partial<Parameters<typeof blockView>[0]> = {}) => ({
  title: 'Write the report',
  startsAt: '2026-12-02T09:00:00Z',
  endsAt: '2026-12-02T10:00:00Z',
  linkedTask: null,
  status: 'planned' as const,
  ...over,
})

describe('AMB-1800 ambient read', () => {
  it('reads exactly the five fields', () => {
    expect([...READ_FIELDS]).toEqual(['title', 'startsAt', 'endsAt', 'linkedTask', 'status'])
    expect(Object.keys(blockView(block())).sort()).toEqual([...READ_FIELDS].sort())
  })

  it('refreshes on a slow cycle', () => {
    expect(PLAN_REFRESH_MINUTES).toBe(5)
  })

  it('shows the next block, not a past one', () => {
    const blocks = [
      block({ endsAt: '2026-12-02T08:00:00Z' }),
      block({ startsAt: '2026-12-02T11:00:00Z' }),
    ]
    expect(nextBlockArea(blocks, '2026-12-02T09:30:00Z')?.startsAt).toBe('2026-12-02T11:00:00Z')
  })

  it('shows an empty area when the day has no plan', () => {
    expect(nextBlockArea([], '2026-12-02T09:30:00Z')).toBeNull()
  })

  it('never treats an ended block as current', () => {
    expect(isCurrent(block(), '2026-12-02T10:00:00Z')).toBe(false)
    expect(isCurrent(block(), '2026-12-02T09:30:00Z')).toBe(true)
  })

  it('reads locally so the last plan works offline', () => {
    expect(readsLocally()).toBe(true)
  })
})
