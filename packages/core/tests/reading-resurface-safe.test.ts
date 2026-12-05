import { describe, expect, it } from 'vitest'
import {
  NEW_PER_DAY_DEFAULT,
  RESTORE_WINDOW_DAYS,
  clampLimit,
  resurfaceHighlights,
  resurfaceQueue,
  resurfaceSeen,
  restoreHighlight,
  triageUpdate,
  type HighlightRow,
} from '../src/reading'

const today = new Date('2026-11-30T12:00:00Z')

function row(over: Partial<HighlightRow> & { id: number }): HighlightRow {
  return { sourceId: 1, text: `highlight ${over.id}`, strength: 0.5, triaged: 0, ...over }
}

describe('resurface weight and queue observed behaviour (18.77 HLQ-002)', () => {
  it('never_reviewed_weight_0_75', () => {
    const queue = resurfaceHighlights([row({ id: 1, lastReviewedAt: null })], today)
    expect(queue[0]!.weight).toBeCloseTo(0.75, 10)
  })

  it('fourteen_days_halves_weight', () => {
    const queue = resurfaceHighlights(
      [row({ id: 1, lastReviewedAt: '2026-11-16T12:00:00Z' })],
      today,
    )
    expect(queue[0]!.weight).toBeCloseTo(0.25, 10)
  })

  it('kept_boost_capped_at_1', () => {
    const queue = resurfaceHighlights(
      [row({ id: 1, strength: 0.9, triaged: 1, lastReviewedAt: today.toISOString() })],
      today,
    )
    expect(queue[0]!.weight).toBe(1)
  })

  it('discarded_excluded', () => {
    expect(resurfaceHighlights([row({ id: 1, triaged: 2 })], today)).toEqual([])
  })

  it('invalid_review_date_finite_weight', () => {
    const result = resurfaceQueue([row({ id: 1, lastReviewedAt: 'garbage' })], today)
    expect(result.repairedDates).toBe(1)
    expect(result.items).toHaveLength(1)
    expect(Number.isFinite(result.items[0]!.weight)).toBe(true)
    expect(result.items[0]!.weight).toBeCloseTo(0.75, 10)
  })

  it('a future review date is treated as today rather than given extra weight', () => {
    const result = resurfaceQueue([row({ id: 1, lastReviewedAt: '2027-01-01T12:00:00Z' })], today)
    expect(result.futureDates).toBe(1)
    expect(result.items[0]!.weight).toBeCloseTo(0.5, 10)
  })

  it('ties_by_lower_id', () => {
    const same = { strength: 0.5, lastReviewedAt: '2026-11-16T12:00:00Z' }
    const queue = resurfaceHighlights([row({ id: 7, ...same }), row({ id: 2, ...same })], today)
    expect(queue.map((h) => h.id)).toEqual([2, 7])
  })

  it('limit_clamped_to_1', () => {
    const rows = [row({ id: 1 }), row({ id: 2 })]
    expect(resurfaceHighlights(rows, today, -1)).toHaveLength(1)
    expect(resurfaceHighlights(rows, today, 0)).toHaveLength(1)
    expect(resurfaceHighlights(rows, today, Number.NaN)).toHaveLength(2)
    expect(clampLimit(999)).toBe(50)
  })

  it('new_candidates_limited_to_3_slots', () => {
    const fresh = Array.from({ length: 8 }, (_, i) => row({ id: i + 1, lastReviewedAt: null }))
    const kept = Array.from({ length: 4 }, (_, i) =>
      row({ id: 100 + i, strength: 0.3, triaged: 1, lastReviewedAt: '2026-11-20T12:00:00Z' }),
    )
    const result = resurfaceQueue([...fresh, ...kept], today)
    expect(NEW_PER_DAY_DEFAULT).toBe(3)
    expect(result.items).toHaveLength(7)
    expect(result.items.filter((h) => h.lastReviewedAt === null)).toHaveLength(3)
    // The kept highlights keep their place in the queue.
    expect(result.items.filter((h) => h.triaged === 1)).toHaveLength(4)
  })

  it('restore_after_discard', () => {
    const discarded = row({
      id: 1,
      triaged: 2,
      strength: 0.1,
      lastReviewedAt: '2026-11-25T12:00:00Z',
    })
    expect(restoreHighlight(discarded, today)).toEqual({
      triaged: 0,
      strength: 0.25,
      lastReviewedAt: today.toISOString(),
    })
    const old = row({ id: 2, triaged: 2, lastReviewedAt: '2026-09-01T12:00:00Z' })
    expect(restoreHighlight(old, today)).toBeNull()
    expect(RESTORE_WINDOW_DAYS).toBe(30)
    // A highlight that was never discarded is not "restored" into a weaker state.
    expect(restoreHighlight(row({ id: 3, triaged: 1 }), today)).toBeNull()
  })

  it('discard_quarter_strength_0_4_to_0_1', () => {
    expect(triageUpdate(row({ id: 1, strength: 0.4 }), 'discard', today).strength).toBeCloseTo(
      0.1,
      10,
    )
  })

  it('seen_adds_0_05_keeps_state', () => {
    const seen = resurfaceSeen(row({ id: 1, strength: 0.4, triaged: 1 }), today)
    expect(seen.strength).toBeCloseTo(0.45, 10)
    expect(seen.triaged).toBe(1)
  })
})
