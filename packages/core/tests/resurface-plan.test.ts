/**
 * Planning today's resurfacing (spec 18.03, ANN-007).
 *
 * The three rules are the tests: a promoted highlight stops resurfacing, the day has a cap, and a
 * highlight seen three times is offered for discard instead of being shown a fourth time.
 */
import { describe, it, expect } from 'vitest'
import {
  RESURFACE_DAILY_CAP,
  discardSuggestion,
  planResurfacing,
  type ResurfaceCandidate,
  resurfaceAgeLabel,
} from '../src/reading/resurface-plan'

const today = new Date('2026-12-02T09:00:00Z')

const row = (id: number, over: Partial<ResurfaceCandidate> = {}): ResurfaceCandidate => ({
  id,
  sourceId: 1,
  text: `highlight ${id}`,
  strength: 0.5,
  lastReviewedAt: null,
  triaged: 1,
  cardId: null,
  seenCount: 0,
  ...over,
})

describe('planResurfacing', () => {
  it('shows at most the daily cap', () => {
    const rows = Array.from({ length: 9 }, (_, i) => row(i + 1))
    expect(planResurfacing(rows, today).show).toHaveLength(RESURFACE_DAILY_CAP)
  })

  it('never lets a promoted highlight take a slot', () => {
    // The promoted one is the strongest by construction (never reviewed), so a filter applied after the
    // cap would have shown four instead of five.
    const rows = [row(1, { cardId: 77 }), row(2), row(3), row(4), row(5), row(6)]
    const planned = planResurfacing(rows, today)
    expect(planned.show.map((h) => h.id)).not.toContain(1)
    expect(planned.show).toHaveLength(RESURFACE_DAILY_CAP)
  })

  it('leaves discarded highlights out', () => {
    const rows = [row(1, { triaged: 2 }), row(2)]
    expect(planResurfacing(rows, today).show.map((h) => h.id)).toEqual([2])
  })

  it('offers discard for a highlight seen three times, and not for one seen twice', () => {
    const rows = [row(1, { seenCount: 3 }), row(2, { seenCount: 2 })]
    const planned = planResurfacing(rows, today)
    expect(planned.offerDiscard.map((h) => h.id)).toEqual([1])
  })

  it('still shows a highlight it offers for discard: the offer is not a removal', () => {
    const planned = planResurfacing([row(1, { seenCount: 4 })], today)
    expect(planned.show.map((h) => h.id)).toEqual([1])
    expect(planned.offerDiscard.map((h) => h.id)).toEqual([1])
  })

  it('honours a caller that wants a smaller cap', () => {
    const rows = Array.from({ length: 6 }, (_, i) => row(i + 1))
    expect(planResurfacing(rows, today, { cap: 2 }).show).toHaveLength(2)
  })

  it('is empty and calm when there is nothing to resurface', () => {
    expect(planResurfacing([], today)).toEqual({ show: [], offerDiscard: [] })
  })

  it('keeps the weight order the review flow uses, so the two cannot disagree', () => {
    // Same strength, one reviewed a month ago and one never: the never-reviewed one is due.
    const rows = [
      row(1, { lastReviewedAt: '2026-11-02T09:00:00Z', strength: 0.2 }),
      row(2, { lastReviewedAt: null, strength: 0.2 }),
    ]
    expect(planResurfacing(rows, today).show.map((h) => h.id)).toEqual([2, 1])
  })
})

describe('discardSuggestion', () => {
  it('says nothing before the threshold', () => {
    expect(discardSuggestion(2)).toBeNull()
  })

  it('states the count and the choice, so the suggestion is not a mystery', () => {
    expect(discardSuggestion(3)).toBe('Shown 3 times without a decision. Keep it or let it go?')
  })

  it('offers a discard for a highlight that was seen enough times even past the daily cap', () => {
    const rows = [
      ...Array.from({ length: 5 }, (_, i) => row(i + 1, { strength: 0.9, seenCount: 0 })),
      row(99, { strength: 0.1, seenCount: 3 }),
    ]
    const plan = planResurfacing(rows, today)
    expect(plan.show).toHaveLength(5)
    expect(plan.show.map((h) => h.id)).not.toContain(99)
    expect(plan.offerDiscard.map((h) => h.id)).toEqual([99])
  })

  it('describes how long ago a highlight was reviewed', () => {
    expect(resurfaceAgeLabel(null, today)).toBe('not reviewed yet')
    expect(resurfaceAgeLabel('2026-12-02T08:00:00Z', today)).toBe('reviewed today')
    expect(resurfaceAgeLabel('2026-12-01T08:00:00Z', today)).toBe('reviewed yesterday')
    expect(resurfaceAgeLabel('2026-11-02T08:00:00Z', today)).toBe('reviewed 30 days ago')
  })
})
