/**
 * PLN-325 — the marks a saved plan carries: stale when the review history moved enough, past when
 * the exam day has gone, orphaned when the exam row is gone, and never offered for recompute in the
 * last two cases.
 */
import { describe, expect, it } from 'vitest'
import {
  reviewsThatMarkStale,
  savedPlanMarks,
  STALE_REVIEW_FRACTION,
} from '../src/exam-prep/saved-plan'

const base = {
  computedAt: '2026-12-01T09:00:00.000Z',
  acceptedAt: null,
  reviewsSince: 0,
  cardsAddedSince: 0,
  examDay: '2026-12-20',
  today: '2026-12-08',
}

describe('reviewsThatMarkStale', () => {
  it('is five percent of the plan, and never fewer than one review', () => {
    expect(STALE_REVIEW_FRACTION).toBe(0.05)
    expect(reviewsThatMarkStale(200)).toBe(10)
    expect(reviewsThatMarkStale(10)).toBe(1)
    expect(reviewsThatMarkStale(0)).toBe(1)
  })
})

describe('savedPlanMarks', () => {
  it('is fresh and offers a recompute when nothing moved', () => {
    const marks = savedPlanMarks({ ...base, reviewsSince: 3 }, { plannedReviews: 200 })
    expect(marks.stale).toBe(false)
    expect(marks.reasons).toEqual([])
    expect(marks.offerRecompute).toBe(true)
    expect(marks.computedAt).toBe('2026-12-01T09:00:00.000Z')
  })

  it('marks a plan stale when the reviews pass the threshold, keeping the computed date', () => {
    const marks = savedPlanMarks({ ...base, reviewsSince: 10 }, { plannedReviews: 200 })
    expect(marks.stale).toBe(true)
    expect(marks.reasons).toEqual(['reviews'])
    expect(marks.computedAt).toBe('2026-12-01T09:00:00.000Z')
    expect(marks.offerRecompute).toBe(true)
  })

  it('marks a plan stale when cards were added, even with no reviews', () => {
    const marks = savedPlanMarks({ ...base, cardsAddedSince: 2 }, { plannedReviews: 200 })
    expect(marks.stale).toBe(true)
    expect(marks.reasons).toEqual(['cards'])
  })

  it('marks a passed exam as past and never offers a recompute', () => {
    const marks = savedPlanMarks({ ...base, today: '2026-12-21' }, { plannedReviews: 200 })
    expect(marks.past).toBe(true)
    expect(marks.offerRecompute).toBe(false)
    expect(marks.stale).toBe(false)
  })

  it('marks a plan whose exam row is gone as orphaned, never offered', () => {
    const marks = savedPlanMarks({ ...base, examDay: null }, { plannedReviews: 200 })
    expect(marks.orphaned).toBe(true)
    expect(marks.offerRecompute).toBe(false)
  })
})
