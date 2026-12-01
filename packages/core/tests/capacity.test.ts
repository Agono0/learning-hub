/**
 * Capacity and size (spec 22/10 REL-1101 … REL-1108, 22/19 REL-2101 … REL-2105).
 */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PAGE_SIZE,
  LOW_SPACE_FLOOR_BYTES,
  REQUEST_BUDGETS,
  budgetFor,
  buildCapacityReport,
  checkRequestBudget,
  databaseSizeReport,
  daysUntilLimit,
  growthPerDay,
  limitState,
  lowSpaceAdvice,
  planCleanup,
} from '../src/capacity'

const size = databaseSizeReport({
  pageCount: 1000,
  freePages: 200,
  tables: [
    { table: 'revlog', rows: 50_000, bytes: 2_000_000 },
    { table: 'cards', rows: 1_200, bytes: 1_000_000 },
  ],
})

describe('where the space goes (REL-1101, REL-2101)', () => {
  it('separates live pages from free pages and names the largest table', () => {
    expect(size.totalBytes).toBe(1000 * DEFAULT_PAGE_SIZE)
    expect(size.freeBytes).toBe(200 * DEFAULT_PAGE_SIZE)
    expect(size.usedBytes).toBe(800 * DEFAULT_PAGE_SIZE)
    expect(size.tables[0]?.table).toBe('revlog')
  })

  it('says when a vacuum would return a meaningful amount (REL-2104)', () => {
    expect(size.freeShare).toBeCloseTo(0.2, 5)
    expect(size.vacuumWorthwhile).toBe(true)
    expect(
      databaseSizeReport({ pageCount: 1000, freePages: 10, tables: [] }).vacuumWorthwhile,
    ).toBe(false)
  })

  it('does not invent a share for an empty file', () => {
    expect(databaseSizeReport({ pageCount: 0, freePages: 0, tables: [] }).freeShare).toBe(0)
  })
})

describe('growth (REL-1102)', () => {
  it('needs two samples before it calls anything growth', () => {
    expect(growthPerDay([{ at: '2026-12-01T00:00:00Z', bytes: 100 }])).toBeNull()
  })

  it('computes bytes per day between the first and last sample', () => {
    const perDay = growthPerDay([
      { at: '2026-11-01T00:00:00Z', bytes: 1_000_000 },
      { at: '2026-12-01T00:00:00Z', bytes: 4_000_000 },
    ])
    expect(perDay).toBeCloseTo(100_000, 0)
  })

  it('says when the cap arrives, and says nothing when it never will', () => {
    expect(daysUntilLimit(4_000_000, 10_000_000, 100_000)).toBeCloseTo(60, 5)
    expect(daysUntilLimit(4_000_000, 10_000_000, null)).toBeNull()
    expect(daysUntilLimit(4_000_000, 10_000_000, 0)).toBeNull()
    expect(daysUntilLimit(11_000_000, 10_000_000, 100_000)).toBe(0)
  })
})

describe('being near a limit is not being at it (REL-1106)', () => {
  it('separates ok, near and at-limit', () => {
    expect(limitState(10, 100)).toBe('ok')
    expect(limitState(80, 100)).toBe('near')
    expect(limitState(100, 100)).toBe('at-limit')
    expect(limitState(1, 0)).toBe('at-limit')
  })
})

describe('request budgets (REL-1104)', () => {
  const budget = { feature: 'export', limit: 2, windowMs: 60_000 }

  it('allows a request inside the budget and says what is left', () => {
    expect(
      checkRequestBudget(budget, { feature: 'export', used: 1, windowStartMs: 0 }, 1000),
    ).toEqual({
      allowed: true,
      remaining: 1,
      retryAfterMs: 0,
    })
  })

  it('blocks at the limit and says how long to wait', () => {
    expect(
      checkRequestBudget(budget, { feature: 'export', used: 2, windowStartMs: 0 }, 15_000),
    ).toEqual({
      allowed: false,
      remaining: 0,
      retryAfterMs: 45_000,
    })
  })

  it('resets when the window has passed', () => {
    expect(
      checkRequestBudget(budget, { feature: 'export', used: 2, windowStartMs: 0 }, 60_001).allowed,
    ).toBe(true)
  })

  it('states a budget for every feature that has one', () => {
    for (const b of REQUEST_BUDGETS) expect(b.limit).toBeGreaterThan(0)
    expect(budgetFor('ai-call')?.limit).toBe(60)
    expect(budgetFor('unknown-feature')).toBeUndefined()
  })
})

describe('cleanup (REL-1107)', () => {
  const now = Date.UTC(2026, 11, 1)
  const rows = [
    { id: 'old', table: 'exports', lastUsedAtMs: now - 90 * 86_400_000, bytes: 1000 },
    { id: 'fresh', table: 'exports', lastUsedAtMs: now - 86_400_000, bytes: 5000 },
  ]

  it('plans only rows past the grace period, oldest first', () => {
    const plan = planCleanup(rows, now)
    expect(plan.ids).toEqual(['old'])
    expect(plan.bytesFreed).toBe(1000)
    expect(plan.kept).toBe(1)
  })

  it('caps the run', () => {
    const many = Array.from({ length: 10 }, (_, i) => ({
      id: `r${i}`,
      table: 'exports',
      lastUsedAtMs: now - 100 * 86_400_000 + i,
      bytes: 1,
    }))
    expect(planCleanup(many, now, { limit: 3 }).ids).toHaveLength(3)
  })
})

describe('the capacity page (REL-1108)', () => {
  it('leads with the rows that need attention', () => {
    const report = buildCapacityReport({
      size,
      largestLimitBytes: 10 * 1024 * 1024,
      budgets: [
        { feature: 'ai-call', used: 10, limit: 60 },
        { feature: 'export', used: 5, limit: 5 },
      ],
    })
    expect(report.attention).toBe(true)
    expect(report.rows[0]?.name).toBe('budget: export')
    expect(report.rows[0]?.state).toBe('at-limit')
  })

  it('is quiet when everything is comfortably inside', () => {
    const report = buildCapacityReport({
      size: databaseSizeReport({ pageCount: 10, freePages: 0, tables: [] }),
      largestLimitBytes: 10 * 1024 * 1024,
      budgets: [{ feature: 'ai-call', used: 1, limit: 60 }],
    })
    expect(report.attention).toBe(false)
  })
})

describe('a phone with very little space (REL-2105)', () => {
  it('warns below the floor and refuses at zero, without deleting anything', () => {
    expect(lowSpaceAdvice(LOW_SPACE_FLOOR_BYTES + 1).state).toBe('ok')
    expect(lowSpaceAdvice(LOW_SPACE_FLOOR_BYTES - 1).messageKey).toBe('storage.low')
    expect(lowSpaceAdvice(0).messageKey).toBe('storage.full')
  })
})
