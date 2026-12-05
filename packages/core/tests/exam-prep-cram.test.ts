import { describe, expect, it } from 'vitest'
import {
  CRAM_DEFAULTS,
  CRAM_HONEST_LINE,
  cramWindow,
  planCramPrep,
  planExamPrep,
  rankCramCandidates,
} from '../src/index'
import { DAY, NOW, mixedDeck } from './readiness-fixtures'

const exam = (d: number) => new Date(NOW.getTime() + d * DAY)

describe('cram mode (PLN-124)', () => {
  it('is offered only inside the window the learner set', () => {
    expect(cramWindow(NOW, exam(2)).reason).toBe('open')
    const outside = cramWindow(NOW, exam(9))
    expect(outside.open).toBe(false)
    expect(outside.reason).toBe('outside-window')
    expect(outside.message).toContain('Cram mode opens 3 days before the exam')
    expect(cramWindow(NOW, exam(9), 14).open).toBe(true)
    expect(cramWindow(NOW, exam(-1)).reason).toBe('expired')
    expect(cramWindow(NOW, new Date('nope')).reason).toBe('invalid')
  })

  it('clamps the window to the last-days range', () => {
    expect(cramWindow(NOW, exam(1), 0).windowDays).toBe(1)
    expect(cramWindow(NOW, exam(1), 99).windowDays).toBe(CRAM_DEFAULTS.maxWindowDays)
  })

  it('ranks by gain per minute, so a fast small gain can outrank a slow large one', () => {
    const slowBig = { cardId: 1, gain: 0.1, medianSeconds: 120 }
    const fastSmall = { cardId: 2, gain: 0.04, medianSeconds: 10 }
    expect(rankCramCandidates([slowBig, fastSmall]).ranked.map((c) => c.cardId)).toEqual([2, 1])
    // The same two cards once the fast card is measured as slow: raw gain wins again.
    expect(
      rankCramCandidates([slowBig, { ...fastSmall, medianSeconds: 300 }]).ranked.map(
        (c) => c.cardId,
      ),
    ).toEqual([1, 2])
  })

  it('counts cards ranked on the overall median and says the ranking is partly estimated', () => {
    const r = rankCramCandidates([
      { cardId: 1, gain: 0.1, medianSeconds: 30 },
      { cardId: 2, gain: 0.1, medianSeconds: 90 },
      { cardId: 3, gain: 0.1, medianSeconds: null },
    ])
    expect(r.estimatedCards).toBe(1)
    expect(r.fallbackSeconds).toBe(60)
    expect(r.ranked.find((c) => c.cardId === 3)!.seconds).toBe(60)
  })

  it('builds a plan that keeps the daily ceiling and never hides the readiness figure', async () => {
    const built = await planCramPrep(mixedDeck(40, 7), NOW, exam(2), 0.85, { perDay: 5 })
    expect(built.ok).toBe(true)
    if (!built.ok) return
    expect(built.plan.mode).toBe('cram')
    expect(built.plan.cram!.rankedBy).toBe('gain-per-minute')
    expect(built.plan.options.perDay).toBe(5)
    expect(built.plan.cram!.perDay).toBe(5)
    for (const d of built.plan.days) expect(d.reviews.length).toBeLessThanOrEqual(5)
    // Rule 7: the estimate stays visible, and the honest line is the one the screen shows.
    expect(built.plan.summary.seenCards).toBeGreaterThan(0)
    expect(built.plan.confidence.level).toBeTruthy()
    expect(built.plan.cram!.honestLine).toBe(CRAM_HONEST_LINE)
  })

  it('refuses outside the window instead of planning', async () => {
    const refused = await planCramPrep(mixedDeck(10, 1), NOW, exam(30), 0.85)
    expect(refused.ok).toBe(false)
    if (refused.ok) return
    expect(refused.reason).toBe('outside-window')
    expect(refused.message).toContain('Cram mode opens')
  })

  it('leaving cram mode returns the normal plan over the same inputs', async () => {
    const cards = mixedDeck(30, 3)
    const crammed = await planCramPrep(cards, NOW, exam(2), 0.85)
    const normal = await planExamPrep(cards, NOW, exam(2), 0.85)
    expect(crammed.ok).toBe(true)
    if (!crammed.ok) return
    expect(normal!.mode).toBeUndefined()
    expect(normal!.cram).toBeUndefined()
    // Nothing is written by either mode, so the same inputs give the same starting figure.
    expect(crammed.plan.summary.baseline).toBe(normal!.summary.baseline)
    expect(crammed.plan.summary.seenCards).toBe(normal!.summary.seenCards)
  })
})
