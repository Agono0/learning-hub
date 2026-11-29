import { describe, expect, it } from 'vitest'
import {
  MAX_AGE_DAYS,
  MAX_NAME_CHARS,
  MAX_PINS,
  MAX_VERSIONS,
  planRetention,
  type RetentionRow,
} from '../src/history/index'

const DAY = 86_400_000
const NOW = Date.UTC(2026, 5, 1)

function rows(
  count: number,
  ageOf: (version: number) => number,
  extra: (v: number) => Partial<RetentionRow> = () => ({}),
): RetentionRow[] {
  return Array.from({ length: count }, (_, i) => ({
    version: i + 1,
    createdAt: NOW - ageOf(i + 1),
    pinned: false,
    reason: 'save' as const,
    ...extra(i + 1),
  }))
}

describe('planRetention (fake clock)', () => {
  it('keeps the documented limits', () => {
    expect([MAX_VERSIONS, MAX_AGE_DAYS, MAX_PINS, MAX_NAME_CHARS]).toEqual([200, 90, 20, 60])
  })

  it('removes nothing from a small recent history', () => {
    expect(
      planRetention(
        rows(50, (v) => (50 - v) * 1000),
        NOW,
      ),
    ).toEqual([])
    expect(planRetention([], NOW)).toEqual([])
  })

  it('removes unprotected versions older than 90 days, never version 1, a baseline, a pin or the newest', () => {
    const old = (v: number) => (v <= 10 ? 120 * DAY : 1000)
    const plan = planRetention(
      rows(12, old, (v) =>
        v === 3 ? { pinned: true } : v === 4 ? { reason: 'baseline' as const } : {},
      ),
      NOW,
    )
    expect(plan).toEqual([2, 5, 6, 7, 8, 9, 10])
  })

  it('never removes the newest version even when it is old', () => {
    expect(
      planRetention(
        rows(3, () => 400 * DAY),
        NOW,
      ),
    ).toEqual([2])
  })

  it('trims the oldest unprotected versions down to 200 and keeps the pinned ones', () => {
    const list = rows(
      260,
      (v) => (260 - v) * 1000,
      (v) => (v === 7 || v === 8 ? { pinned: true } : {}),
    )
    const plan = planRetention(list, NOW)
    expect(list.length - plan.length).toBe(200)
    expect(plan).not.toContain(1)
    expect(plan).not.toContain(7)
    expect(plan).not.toContain(8)
    expect(plan).not.toContain(260)
    expect(plan[0]).toBe(2)
    expect(plan).toEqual([...plan].sort((a, b) => a - b))
  })

  it('stops when only protected versions are left', () => {
    const list = rows(
      230,
      () => 1000,
      () => ({ pinned: true }),
    )
    expect(planRetention(list, NOW)).toEqual([])
  })
})
