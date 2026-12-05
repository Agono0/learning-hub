/**
 * Core tests for the review heatmap (RH-001): the three day windows, the
 * year/month/week grids, and the rule that decides whether a shade is honest.
 *
 * What is pinned here: the year grid is 53 Monday-aligned columns with weeks
 * across and weekdays down; the month grid is a calendar (its leading blanks
 * put the 1st on the right weekday); the week grid is exactly seven days; a day
 * outside the window or after today never contributes a count; and an empty
 * history renders empty cells with a zero summary rather than a plausible shape.
 */
import { describe, expect, it } from 'vitest'
import {
  aggregateMetricDays,
  buildReviewHeatmap,
  reviewHeatmapWindow,
  REVIEW_HEATMAP_YEAR_WEEKS,
  type MetricDay,
} from '../src/metrics'

const TODAY = '2026-12-05' // a Saturday

/** Monday-based weekday index of a day key, computed independently of the module. */
function weekdayOf(day: string): number {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7
}

function shift(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

function span(from: string, to: string): number {
  let n = 0
  let cursor = from
  while (cursor <= to) {
    n += 1
    cursor = shift(cursor, 1)
  }
  return n
}

const series = (entries: Record<string, number>): MetricDay[] =>
  Object.entries(entries).map(([day, value]) => ({ day, value }))

describe('reviewHeatmapWindow', () => {
  it('year: 53 Monday-aligned week columns ending in today’s week', () => {
    const w = reviewHeatmapWindow('year', TODAY)
    expect(weekdayOf(w.from)).toBe(0) // Monday-based 0
    expect(w.from).toBe('2025-12-01')
    expect(w.to).toBe('2026-12-06')
    expect(span(w.from, w.to)).toBe(REVIEW_HEATMAP_YEAR_WEEKS * 7)
    expect(w.from <= TODAY && TODAY <= w.to).toBe(true)
  })

  it('month: the whole calendar month today falls in', () => {
    expect(reviewHeatmapWindow('month', '2026-12-05')).toEqual({
      from: '2026-12-01',
      to: '2026-12-31',
    })
    // February in a leap year is 29 days, and the window must follow the calendar.
    expect(reviewHeatmapWindow('month', '2028-02-10')).toEqual({
      from: '2028-02-01',
      to: '2028-02-29',
    })
  })

  it('week: today’s Monday-to-Sunday week', () => {
    expect(reviewHeatmapWindow('week', TODAY)).toEqual({
      from: '2026-11-30',
      to: '2026-12-06',
    })
    // A Monday is its own window start, not the Monday of last week.
    expect(reviewHeatmapWindow('week', '2026-11-30')).toEqual({
      from: '2026-11-30',
      to: '2026-12-06',
    })
  })
})

describe('buildReviewHeatmap — year', () => {
  const grid = buildReviewHeatmap(
    series({
      '2026-12-01': 4,
      '2026-12-03': 12,
      '2025-11-30': 99, // the day before the window: must not shade anything
    }),
    'year',
    TODAY,
  )
  if (grid.range !== 'year') throw new Error('expected a year grid')

  it('draws 53 columns × 7 rows, oldest day first', () => {
    expect(grid.columns).toBe(REVIEW_HEATMAP_YEAR_WEEKS)
    expect(grid.cells).toHaveLength(REVIEW_HEATMAP_YEAR_WEEKS * 7)
    expect(grid.cells[0]!.day).toBe('2025-12-01')
    expect(grid.cells[grid.cells.length - 1]!.day).toBe('2026-12-06')
  })

  it('puts each day in the row of its weekday and the column of its week', () => {
    grid.cells.forEach((cell, index) => {
      expect(cell.row).toBe(weekdayOf(cell.day))
      expect(cell.column).toBe(Math.floor(index / 7))
    })
    // Every slot is used exactly once.
    expect(new Set(grid.cells.map((c) => `${c.column}:${c.row}`)).size).toBe(grid.cells.length)
  })

  it('marks only the days after today as placeholders', () => {
    expect(grid.cells.filter((c) => c.future).map((c) => c.day)).toEqual(['2026-12-06'])
  })

  it('counts only days inside the window and shades against the busiest of them', () => {
    expect(grid.max).toBe(12)
    const byDay = new Map(grid.cells.map((c) => [c.day, c]))
    expect(byDay.get('2026-12-03')!.value).toBe(12)
    expect(byDay.get('2026-12-03')!.level).toBe(4)
    expect(byDay.get('2026-12-01')!.value).toBe(4)
    expect(byDay.get('2026-12-01')!.level).toBe(2)
    expect(byDay.get('2026-12-02')!.level).toBe(0)
    expect(byDay.get('2025-11-30')).toBeUndefined()
  })

  it('labels every month on the column that holds its first day', () => {
    expect(grid.monthStarts[0]).toEqual({ column: 0, month: 12, year: 2025 })
    expect(grid.monthStarts[grid.monthStarts.length - 1]).toEqual({
      column: 52,
      month: 12,
      year: 2026,
    })
    expect(grid.monthStarts).toHaveLength(13)
    expect(grid.monthStarts.map((m) => m.column)).toEqual(
      [...grid.monthStarts.map((m) => m.column)].sort((a, b) => a - b),
    )
  })
})

describe('buildReviewHeatmap — month', () => {
  const grid = buildReviewHeatmap(series({ '2026-12-05': 6 }), 'month', TODAY)
  if (grid.range !== 'month') throw new Error('expected a month grid')

  it('reads as a calendar: 1 December 2026 is a Tuesday', () => {
    expect(grid.year).toBe(2026)
    expect(grid.month).toBe(12)
    expect(grid.leadingBlanks).toBe(1)
    expect(grid.cells).toHaveLength(31)
    expect(grid.cells[0]).toMatchObject({ day: '2026-12-01', row: 1, column: 0 })
    expect(grid.cells[30]).toMatchObject({ day: '2026-12-31', row: 3, column: 4 })
    expect(grid.columns).toBe(5)
  })

  it('keeps the rest of the month as placeholders after today', () => {
    expect(grid.cells.filter((c) => c.future).map((c) => c.day)).toEqual(
      Array.from({ length: 26 }, (_, i) => `2026-12-${String(i + 6).padStart(2, '0')}`),
    )
  })

  it('counts the days inside the month', () => {
    const today = grid.cells.find((c) => c.day === '2026-12-05')!
    expect(today.value).toBe(6)
    expect(today.level).toBe(4)
    expect(grid.max).toBe(6)
  })
})

describe('buildReviewHeatmap — week', () => {
  const grid = buildReviewHeatmap(
    series({ '2026-11-30': 3, '2026-12-02': 7, '2026-12-05': 1, '2026-12-09': 40 }),
    'week',
    TODAY,
  )
  if (grid.range !== 'week') throw new Error('expected a week grid')

  it('is exactly seven cells, Monday to Sunday', () => {
    expect(grid.cells.map((c) => c.day)).toEqual([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ])
    expect(grid.cells.map((c) => c.row)).toEqual([0, 1, 2, 3, 4, 5, 6])
  })

  it('carries the counts of that week only, with the rest of the week as placeholders', () => {
    expect(grid.cells.map((c) => c.value)).toEqual([3, 0, 7, 0, 0, 1, 0])
    expect(grid.max).toBe(7)
    expect(grid.cells.filter((c) => c.future).map((c) => c.day)).toEqual(['2026-12-06'])
  })
})

describe('an empty history', () => {
  it('renders empty cells in every range instead of inventing activity', () => {
    for (const range of ['year', 'month', 'week'] as const) {
      const grid = buildReviewHeatmap([], range, TODAY)
      expect(grid.max).toBe(0)
      expect(grid.cells.length).toBeGreaterThan(0)
      expect(grid.cells.every((c) => c.value === 0 && c.level === 0)).toBe(true)
    }
  })

  it('summarises as zeros: no active days, no run, no busiest day', () => {
    const summary = aggregateMetricDays([])
    expect(summary.total).toBe(0)
    expect(summary.activeDays).toBe(0)
    expect(summary.longestStreak).toBe(0)
    expect(summary.currentStreak).toBe(0)
    expect(summary.maxDay).toBeNull()
  })
})

describe('junk input', () => {
  it('skips malformed days and never throws', () => {
    const grid = buildReviewHeatmap(
      [
        { day: 'not-a-day', value: 5 },
        { day: '2026-12-02', value: -3 },
        { day: '2026-12-04', value: 2 },
      ],
      'week',
      TODAY,
    )
    if (grid.range !== 'week') throw new Error('expected a week grid')
    expect(grid.cells.find((c) => c.day === '2026-12-04')!.value).toBe(2)
    expect(grid.cells.find((c) => c.day === '2026-12-02')!.value).toBe(0)
  })
})
