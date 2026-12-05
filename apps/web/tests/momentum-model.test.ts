import { describe, expect, it } from 'vitest'
import {
  countLabel,
  focusBadgeLabel,
  forecastBars,
  heatTintPercent,
  heatmapIsEmpty,
  reviewTargetOf,
} from '../src/components/dashboard/momentum-model'

describe('countLabel', () => {
  it('pluralizes', () => {
    expect(countLabel(1, 'review', 'reviews')).toBe('1 review')
    expect(countLabel(0, 'review', 'reviews')).toBe('0 reviews')
    expect(countLabel(1, 'card due', 'cards due')).toBe('1 card due')
    expect(countLabel(5, 'card due', 'cards due')).toBe('5 cards due')
  })
})

describe('heatTintPercent', () => {
  it('uses 15 percent for an empty day and 100 for the busiest', () => {
    expect(heatTintPercent(0, 10)).toBe(15)
    expect(heatTintPercent(10, 10)).toBe(100)
    expect(heatTintPercent(5, 10)).toBe(57)
  })
  it('stays at the floor when every day is 0', () => {
    expect(heatTintPercent(0, 0)).toBe(15)
  })
})

describe('heatmapIsEmpty', () => {
  it('is true for no rows or all zeros', () => {
    expect(heatmapIsEmpty([])).toBe(true)
    expect(heatmapIsEmpty([{ count: 0 }, { count: 0 }])).toBe(true)
    expect(heatmapIsEmpty([{ count: 0 }, { count: 2 }])).toBe(false)
  })
})

describe('focusBadgeLabel', () => {
  const start = '2026-11-30T10:00:00.000Z'
  it('counts minutes left, rounding up', () => {
    expect(focusBadgeLabel(start, 25, new Date('2026-11-30T10:00:30.000Z'))).toBe(
      'Focus running · 25 min left',
    )
    expect(focusBadgeLabel(start, 25, new Date('2026-11-30T10:10:00.000Z'))).toBe(
      'Focus running · 15 min left',
    )
  })
  it('says overrun past the plan', () => {
    expect(focusBadgeLabel(start, 25, new Date('2026-11-30T10:25:00.000Z'))).toBe(
      'Focus running · overrun',
    )
  })
  it('falls back to the plan when the start does not parse', () => {
    expect(focusBadgeLabel('nope', 25, new Date())).toBe('Focus running · 25 min')
  })
})

describe('forecastBars', () => {
  const fc = Array.from({ length: 10 }, (_, i) => ({ date: `2026-11-${10 + i}`, count: i }))
  it('puts an overdue bar of 5 before today and keeps 7 day bars', () => {
    const bars = forecastBars(5, [...fc, { date: 'later', count: 9 }])
    expect(bars[0]).toEqual({ date: 'overdue', count: 5 })
    expect(bars[1]).toEqual(fc[0])
    expect(bars).toHaveLength(8)
  })
  it('has no overdue bar when nothing is overdue or the field is missing', () => {
    expect(forecastBars(0, fc)[0]).toEqual(fc[0])
    expect(forecastBars(undefined, fc)).toHaveLength(7)
  })
})

describe('reviewTargetOf', () => {
  it('uses the setting and falls back to 20', () => {
    expect(reviewTargetOf(35)).toBe(35)
    expect(reviewTargetOf(undefined)).toBe(20)
    expect(reviewTargetOf(0)).toBe(20)
    expect(reviewTargetOf(Number.NaN)).toBe(20)
    expect(reviewTargetOf(12.4)).toBe(12)
  })
})
