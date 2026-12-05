/**
 * ANL-002 analytics data retention: window cutoffs, the monthly rollup of older
 * daily rows, and the check that the rollup keeps every month's total exactly.
 */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_RETENTION_WINDOW,
  planRetention,
  retentionCutoffDay,
  retentionWindowSchema,
  rollupMonthly,
  type RetentionWindow,
} from '../src/analytics-retention'
import type { MetricDay } from '../src/metrics'

const TODAY = '2026-12-03'

/** Deterministic pseudo-random integer minutes, so every run sees the same fixture. */
function fixture(startDay: string, count: number): MetricDay[] {
  let seed = 7
  const rows: MetricDay[] = []
  const start = Date.parse(`${startDay}T00:00:00Z`)
  for (let i = 0; i < count; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648
    if (seed % 5 === 0) continue
    const day = new Date(start + i * 86_400_000).toISOString().slice(0, 10)
    rows.push({ day, value: seed % 240 })
  }
  return rows
}

/** Total per month from raw daily rows, computed without the module under test. */
function monthTotalsOf(rows: readonly MetricDay[]): Map<string, number> {
  const totals = new Map<string, number>()
  for (const row of rows) {
    const month = row.day.slice(0, 7)
    totals.set(month, (totals.get(month) ?? 0) + row.value)
  }
  return totals
}

describe('retention window choices', () => {
  it('offers exactly 90 days, 1 year and forever, with forever as the default', () => {
    expect(retentionWindowSchema.options).toEqual(['90d', '1y', 'forever'])
    expect(DEFAULT_RETENTION_WINDOW).toBe('forever')
    expect(retentionWindowSchema.safeParse('2y').success).toBe(false)
  })
})

describe('retentionCutoffDay', () => {
  it.each<[RetentionWindow, string | null]>([
    ['90d', '2026-09-05'],
    ['1y', '2025-12-04'],
    ['forever', null],
  ])('window %s on %s starts keeping detail at %s', (window, expected) => {
    expect(retentionCutoffDay(TODAY, window)).toBe(expected)
  })

  it('counts a month boundary and a leap day correctly', () => {
    // 90 days ending 2024-03-01 includes 2024-02-29 and starts on 2023-12-03.
    expect(retentionCutoffDay('2024-03-01', '90d')).toBe('2023-12-03')
  })

  it('rejects a malformed or impossible day instead of guessing', () => {
    expect(() => retentionCutoffDay('2026-02-30', '90d')).toThrow(RangeError)
    expect(() => retentionCutoffDay('03/12/2026', '90d')).toThrow(RangeError)
  })
})

describe('rollupMonthly', () => {
  it('sums each month and counts its active days, ascending by month', () => {
    const rollup = rollupMonthly([
      { day: '2026-02-01', value: 10 },
      { day: '2026-01-31', value: 5 },
      { day: '2026-02-14', value: 7 },
    ])
    expect(rollup).toEqual([
      { month: '2026-01', total: 5, activeDays: 1 },
      { month: '2026-02', total: 17, activeDays: 2 },
    ])
  })

  it('holds only month, total and count, never a per-day row', () => {
    const [first] = rollupMonthly([{ day: '2025-06-09', value: 3 }])
    expect(Object.keys(first!).sort()).toEqual(['activeDays', 'month', 'total'])
  })
})

describe('planRetention', () => {
  const rows = fixture('2024-01-01', 1000)

  it.each<RetentionWindow>(['90d', '1y', 'forever'])(
    'window %s keeps every month total exactly, rollup plus detail',
    (window) => {
      const plan = planRetention(rows, TODAY, window)
      const rebuilt = new Map<string, number>()
      for (const r of plan.rollups) rebuilt.set(r.month, (rebuilt.get(r.month) ?? 0) + r.total)
      for (const row of plan.keep) {
        const month = row.day.slice(0, 7)
        rebuilt.set(month, (rebuilt.get(month) ?? 0) + row.value)
      }
      const expected = monthTotalsOf(rows)
      expect([...rebuilt.keys()].sort()).toEqual([...expected.keys()].sort())
      for (const [month, total] of expected) {
        expect(rebuilt.get(month), month).toBe(total)
      }
    },
  )

  it('keeps only rows on or after the cutoff and rolls up the rest', () => {
    const plan = planRetention(rows, TODAY, '90d')
    expect(plan.cutoffDay).toBe('2026-09-05')
    expect(plan.keep.every((r) => r.day >= '2026-09-05')).toBe(true)
    const older = rows.filter((r) => r.day < '2026-09-05')
    expect(plan.removedRows).toBe(older.length)
    expect(plan.rollups.reduce((n, r) => n + r.activeDays, 0)).toBe(older.length)
  })

  it('forever keeps every row, rolls up nothing and removes nothing', () => {
    const plan = planRetention(rows, TODAY, 'forever')
    expect(plan.cutoffDay).toBeNull()
    expect(plan.rollups).toEqual([])
    expect(plan.removedRows).toBe(0)
    expect(plan.keep).toHaveLength(rows.length)
  })

  it('does not mutate the caller rows', () => {
    const copy = rows.map((r) => ({ ...r }))
    planRetention(rows, TODAY, '90d')
    expect(rows).toEqual(copy)
  })

  it('reports nothing to clean when every row is already inside the window', () => {
    const recent = [
      { day: '2026-11-20', value: 30 },
      { day: TODAY, value: 12 },
    ]
    const plan = planRetention(recent, TODAY, '90d')
    expect(plan.removedRows).toBe(0)
    expect(plan.rollups).toEqual([])
    expect(plan.keep).toEqual(recent)
  })
})
