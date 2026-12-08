/**
 * ARE-144: the pairs one exam produced.
 *
 * What these pin, in the order it matters:
 *  - a review of a card the exam never asked is not this exam's mix-up, so a
 *    pair from a deck the exam never drew on cannot appear on its page (rule 1);
 *  - the module's own threshold still holds: a pair that happened once never
 *    shows (rule 3);
 *  - the list stops at twenty and counts the rest rather than growing (rule 4).
 */
import { describe, expect, it } from 'vitest'
import { EXAM_CONFUSION_CAP, examConfusionPairs } from '../src/exam-profiles'
import type { RevlogReviewEntry } from '../src/weakness'

const at = (seconds: number) => new Date(Date.UTC(2026, 0, 1, 9, 0, seconds)).toISOString()

/** One miss at a moment: grade 1 is the failure the module looks for. */
const miss = (cardId: number, seconds: number): RevlogReviewEntry => ({
  cardId,
  grade: 1,
  createdAt: at(seconds),
})

const previews = (ids: readonly number[]) => new Map(ids.map((id) => [id, `Card ${id}`]))

describe('examConfusionPairs', () => {
  it('names a pair the exam asked, twice', () => {
    const out = examConfusionPairs({
      cardIds: [1, 2],
      events: [miss(1, 0), miss(2, 30), miss(1, 600), miss(2, 630)],
      previews: previews([1, 2]),
    })
    expect(out.total).toBe(1)
    expect(out.hidden).toBe(0)
    expect(out.pairs[0]).toMatchObject({ cardIdA: 1, cardIdB: 2, failCoOccurrenceCount: 2 })
    expect(out.pairs[0]!.previewA).toBe('Card 1')
    expect(out.pairs[0]!.previewB).toBe('Card 2')
  })

  it('drops a pair whose cards the exam never asked', () => {
    // Cards 3 and 4 are missed together twice, and so are 1 and 2. Only 1 and 2
    // are in the exam's pool, so only that pair may come back.
    const out = examConfusionPairs({
      cardIds: [1, 2],
      events: [
        miss(1, 0),
        miss(2, 30),
        miss(3, 60),
        miss(4, 90),
        miss(1, 600),
        miss(2, 630),
        miss(3, 660),
        miss(4, 690),
      ],
      previews: previews([1, 2, 3, 4]),
    })
    expect(out.pairs.map((pair) => `${pair.cardIdA}:${pair.cardIdB}`)).toEqual(['1:2'])
    expect(out.total).toBe(1)
  })

  it('never shows a pair that happened once', () => {
    const out = examConfusionPairs({
      cardIds: [1, 2],
      events: [miss(1, 0), miss(2, 30)],
      previews: previews([1, 2]),
    })
    expect(out.pairs).toEqual([])
    expect(out.total).toBe(0)
    expect(out.hidden).toBe(0)
  })

  it('stops at the cap and counts the rest', () => {
    // Twenty-five separate pairs, each missed together more than once. The gaps
    // are wide enough that no two pairs fall inside the five-minute window.
    const events: RevlogReviewEntry[] = []
    for (let i = 0; i < 25; i++) {
      const a = i * 2 + 1
      const b = a + 1
      const base = i * 1000
      events.push(miss(a, base), miss(b, base + 30), miss(a, base + 100), miss(b, base + 130))
    }
    const ids = Array.from({ length: 50 }, (_, i) => i + 1)
    const out = examConfusionPairs({ cardIds: ids, events, previews: previews(ids) })
    expect(out.total).toBe(25)
    expect(out.pairs).toHaveLength(EXAM_CONFUSION_CAP)
    expect(out.hidden).toBe(5)
  })
})
