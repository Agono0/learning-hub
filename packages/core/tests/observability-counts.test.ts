import { describe, expect, it } from 'vitest'

import {
  COUNT_DAY_BOUNDARY,
  MAX_COUNT_ROWS,
  MIN_RATE_SAMPLE,
  PROMISES,
  boundedCount,
  countView,
  dayBoundaryLine,
  promisesWithoutCounts,
} from '../src/observability/counts'

const NOW = '2026-12-01T12:00:00.000Z'

describe('REL-2303 the counts a feature must expose', () => {
  it('gives every promise its counts', () => {
    expect(promisesWithoutCounts()).toEqual([])
    expect(PROMISES.find((promise) => promise.key === 'notification-delivery')!.counts).toEqual([
      'attempted',
      'decided',
      'suppressed',
      'delivered',
    ])
  })

  it('fails a promise that has no counts', () => {
    expect(
      promisesWithoutCounts([
        { key: 'bad', statement: 'It always works.', counts: [] },
        { key: 'fine', statement: 'Counts exist.', counts: ['ok'] },
      ]),
    ).toEqual(['bad'])
  })

  it('shows a small number as a number, not a percentage', () => {
    const view = countView({ key: 'delivered', count: 1, computedAt: NOW }, { total: 2, now: NOW })
    expect(MIN_RATE_SAMPLE).toBe(100)
    expect(view.small).toBe(true)
    expect(view.display).toBe('1 of 2')
    expect(view.display).not.toContain('percent')
  })

  it('shows a percentage once the sample is large enough', () => {
    const view = countView(
      { key: 'delivered', count: 90, computedAt: NOW },
      { total: 100, now: NOW },
    )
    expect(view.small).toBe(false)
    expect(view.display).toContain('90.0 percent')
  })

  it('says when a count was last computed and when it is stale', () => {
    const fresh = countView(
      { key: 'delivered', count: 5, computedAt: NOW },
      { total: 10, now: NOW },
    )
    expect(fresh.stale).toBe(false)
    const stale = countView(
      { key: 'delivered', count: 5, computedAt: NOW },
      { total: 10, now: '2026-12-01T14:00:00.000Z' },
    )
    expect(stale.stale).toBe(true)
    expect(stale.asOf).toBe(NOW)
  })

  it('reads with a bound and says when the limit was reached', () => {
    expect(MAX_COUNT_ROWS).toBe(10_000)
    expect(boundedCount({ rowsReached: 10_000, count: 10_000 }).reachedLimit).toBe(true)
    expect(boundedCount({ rowsReached: 5, count: 5 }).reachedLimit).toBe(false)
    expect(() => boundedCount({ rowsReached: 1, count: 1, limit: 20_000 })).toThrow()
  })

  it('states the day boundary it used', () => {
    expect(COUNT_DAY_BOUNDARY).toBe('UTC')
    expect(dayBoundaryLine()).toContain('UTC')
  })
})
