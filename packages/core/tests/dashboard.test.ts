/** @file packages/core/tests/dashboard.test.ts — the status screen (MNT-008). */
import { describe, expect, it } from 'vitest'
import {
  CHECK_MAX_AGE_DAYS,
  carriesScore,
  dashboardTotals,
  rowIsStale,
  rowsNeedingAttention,
  type DashboardRow,
} from '../src/maint/dashboard'

const DAY = 24 * 60 * 60 * 1000

const rows: DashboardRow[] = [
  { id: 'forms', key: 'k1', lastCheckedAt: 1000, owner: 'Ahmed', openDefects: 2 },
  { id: 'dialogs', key: 'k2', lastCheckedAt: null, owner: 'Ahmed', openDefects: 0 },
  { id: 'tables', key: 'k3', lastCheckedAt: 1000, owner: '  ', openDefects: 1 },
]

describe('rowIsStale', () => {
  it('is stale when never checked or older than the limit', () => {
    expect(rowIsStale(rows[1]!, 2000)).toBe(true)
    expect(rowIsStale(rows[0]!, 1000 + (CHECK_MAX_AGE_DAYS + 1) * DAY)).toBe(true)
    expect(rowIsStale(rows[0]!, 1000 + DAY)).toBe(false)
  })
})

describe('rowsNeedingAttention', () => {
  it('lists the never-checked row and the unowned one', () => {
    expect(rowsNeedingAttention(rows, 1000 + DAY).map((r) => r.id)).toEqual(['dialogs', 'tables'])
  })
})

describe('dashboardTotals', () => {
  it('counts rows, defects, never-checked and unowned, and no score', () => {
    expect(dashboardTotals(rows)).toEqual({ rows: 3, openDefects: 3, stale: 1, unowned: 1 })
    expect(carriesScore(dashboardTotals(rows) as unknown as Record<string, unknown>)).toBe(false)
  })
})

describe('carriesScore', () => {
  it('rejects a model with a score in it', () => {
    expect(carriesScore({ score: 92 })).toBe(true)
    expect(carriesScore({ accessibilityGrade: 'A' })).toBe(true)
    expect(carriesScore({ compliancePercent: 88 })).toBe(true)
    expect(carriesScore({ rows: 3 })).toBe(false)
  })
})
