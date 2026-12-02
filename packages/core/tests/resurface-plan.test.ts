/**
 * Planning today's resurfacing (spec 18.03, ANN-007).
 *
 * The three rules are the tests: a promoted highlight stops resurfacing, the day has a cap, and a
 * highlight seen three times is offered for discard instead of being shown a fourth time.
 */
import { describe, it, expect } from 'vitest'
import {
  RESURFACE_DAILY_CAP,
  RESURFACE_REVIEW_LOAD_CAP,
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
    expect(planResurfacing([], today)).toEqual({
      show: [],
      offerDiscard: [],
      quiet: false,
      deferredForLoad: false,
    })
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

  it('shows nothing during quiet hours, and says so', () => {
    const rows = [row(1, { strength: 0.9 }), row(2, { strength: 0.8 })]
    const plan = planResurfacing(rows, today, {
      quiet: { enabled: true, start: '22:00', end: '08:00', nowHHMM: '23:30' },
    })
    expect(plan.quiet).toBe(true)
    expect(plan.show).toEqual([])
    expect(plan.offerDiscard).toEqual([])
  })

  it('treats an overnight quiet window as crossing midnight', () => {
    const rows = [row(1, { strength: 0.9 })]
    const early = planResurfacing(rows, today, {
      quiet: { enabled: true, start: '22:00', end: '08:00', nowHHMM: '06:15' },
    })
    const daytime = planResurfacing(rows, today, {
      quiet: { enabled: true, start: '22:00', end: '08:00', nowHHMM: '09:00' },
    })
    expect(early.quiet).toBe(true)
    expect(daytime.quiet).toBe(false)
    expect(daytime.show).toHaveLength(1)
  })

  it('ignores quiet hours the reader turned off, and an empty window', () => {
    const rows = [row(1, { strength: 0.9 })]
    const off = planResurfacing(rows, today, {
      quiet: { enabled: false, start: '22:00', end: '08:00', nowHHMM: '23:30' },
    })
    const empty = planResurfacing(rows, today, {
      quiet: { enabled: true, start: '08:00', end: '08:00', nowHHMM: '08:00' },
    })
    expect(off.quiet).toBe(false)
    expect(off.show).toHaveLength(1)
    expect(empty.quiet).toBe(false)
  })

  it('stays out of a day that is already full of reviews', () => {
    const rows = [row(1, { strength: 0.9 })]
    const full = planResurfacing(rows, today, {
      reviewLoad: { dueNow: RESURFACE_REVIEW_LOAD_CAP },
    })
    const busy = planResurfacing(rows, today, { reviewLoad: { dueNow: 12 } })
    expect(full.deferredForLoad).toBe(true)
    expect(full.show).toEqual([])
    expect(busy.deferredForLoad).toBe(false)
    expect(busy.show).toHaveLength(1)
  })

  it('takes a load cap the caller sets, so a light reader is not deferred', () => {
    const rows = [row(1, { strength: 0.9 })]
    const plan = planResurfacing(rows, today, { reviewLoad: { dueNow: 12, cap: 10 } })
    expect(plan.deferredForLoad).toBe(true)
  })
})
