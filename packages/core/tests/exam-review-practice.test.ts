/**
 * Practising what a sitting got wrong: the misses of a closed review, capped to
 * what one practice link may name, and split against the live cards so the
 * review queue's own eligibility rules decide what the learner is offered.
 *
 * The behaviour these pin, in the order it matters:
 *  - a blank question and a wrong answer are both misses, and an answer that
 *    arrived after the end instant is a miss too, whatever it said: grading
 *    dropped it, so the sitting never credited it;
 *  - a card asked in two sections is one card to practise, at its first place;
 *  - the cap is the review queue's own explicit-list ceiling, and a plan that
 *    hits it says so instead of splitting silently;
 *  - a suspended, buried or deleted card is named as unavailable, never offered,
 *    because the queue rejects the whole `cardIds` request over one of them.
 */
import { describe, expect, it } from 'vitest'
import {
  buildAttemptReview,
  capPracticeCards,
  collectMissedPractice,
  MAX_MISSED_PRACTICE_CARDS,
  partitionPracticeCards,
  type AttemptReview,
  type ExamPaper,
  type ExamProfileConfig,
  type ReviewLine,
} from '../src/exam-profiles'

const line = (cardId: number, over: Partial<ReviewLine> = {}): ReviewLine => ({
  cardId,
  sectionId: 'a',
  type: 'mcq',
  prompt: `Q${cardId}`,
  options: ['x', 'y'],
  given: 0,
  answered: true,
  correct: false,
  correctIndex: 1,
  accepted: [],
  excluded: false,
  policyApplied: null,
  ...over,
})

const review = (lines: ReviewLine[], sectionId = 'a'): AttemptReview => ({
  sections: [
    {
      id: sectionId,
      total: lines.length,
      answered: lines.filter((l) => l.answered).length,
      correct: lines.filter((l) => l.correct).length,
      lines,
    },
  ],
  total: lines.length,
  answered: lines.filter((l) => l.answered).length,
  correct: lines.filter((l) => l.correct).length,
  excluded: lines.filter((l) => l.excluded).length,
})

describe('collectMissedPractice', () => {
  it('picks the wrong, the blank and the late, and leaves a right answer alone', () => {
    const missed = collectMissedPractice(
      review([
        line(1, { correct: true, given: 1 }),
        line(2),
        line(3, { answered: false, given: null }),
        // Grading drops a late answer, so the line reads unanswered while `given`
        // still holds what was written. That is what makes it late, not blank.
        line(4, { answered: false, excluded: true, given: 0 }),
        // A late record with nothing written is a blank, not a late answer.
        line(5, { answered: false, excluded: true, given: null }),
      ]),
    )
    expect(missed.cards).toEqual([
      { cardId: 2, sectionId: 'a', reason: 'wrong' },
      { cardId: 3, sectionId: 'a', reason: 'blank' },
      { cardId: 4, sectionId: 'a', reason: 'late' },
      { cardId: 5, sectionId: 'a', reason: 'blank' },
    ])
    expect(missed.cardIds).toEqual([2, 3, 4, 5])
    expect(missed.counts).toEqual({ wrong: 1, blank: 2, late: 1 })
    expect([missed.total, missed.capped]).toEqual([4, false])
  })

  it('counts a card asked twice once, where it was first asked', () => {
    const missed = collectMissedPractice({
      sections: [
        {
          id: 'a',
          total: 1,
          answered: 0,
          correct: 0,
          lines: [line(7, { answered: false, given: null })],
        },
        { id: 'b', total: 1, answered: 1, correct: 0, lines: [line(7, { sectionId: 'b' })] },
      ],
      total: 2,
      answered: 1,
      correct: 0,
      excluded: 0,
    })
    expect(missed.cardIds).toEqual([7])
    expect(missed.total).toBe(1)
    expect(missed.counts).toEqual({ wrong: 0, blank: 1, late: 0 })
    expect(missed.cards[0]).toEqual({ cardId: 7, sectionId: 'a', reason: 'blank' })
  })

  it('caps at the review queue ceiling and says the plan is capped', () => {
    const many = Array.from({ length: MAX_MISSED_PRACTICE_CARDS + 20 }, (_, i) => line(i + 1))
    const missed = collectMissedPractice(review(many))
    expect(missed.cardIds).toHaveLength(MAX_MISSED_PRACTICE_CARDS)
    expect(missed.total).toBe(MAX_MISSED_PRACTICE_CARDS + 20)
    expect(missed.capped).toBe(true)
    expect(missed.cards).toHaveLength(MAX_MISSED_PRACTICE_CARDS)
    expect(missed.cardIds[0]).toBe(1)
    expect(missed.cardIds.at(-1)).toBe(MAX_MISSED_PRACTICE_CARDS)
  })

  it('finds nothing to practise in a perfect sitting', () => {
    const missed = collectMissedPractice(review([line(1, { correct: true })]))
    expect(missed).toEqual({
      cardIds: [],
      total: 0,
      capped: false,
      counts: { wrong: 0, blank: 0, late: 0 },
      cards: [],
    })
  })

  it('reads a real graded paper: a wrong answer is wrong and a late one is late', () => {
    const config: ExamProfileConfig = {
      timing: { totalMinutes: 30, allowPause: false, randomSectionOrder: false },
      scoring: {
        pointsPerQuestion: 1,
        negativeFraction: 0,
        partialCredit: 'none',
        sectionWeights: null,
        passFraction: 0.5,
        bands: [],
      },
      sections: [
        {
          id: 'a',
          nameEn: 'A',
          nameAr: 'أ',
          count: 3,
          minutes: null,
          mix: [{ type: 'mcq', weight: 1 }],
          lockOnLeave: false,
        },
      ],
    }
    const paper: ExamPaper = {
      seed: 1,
      order: ['a'],
      report: {} as ExamPaper['report'],
      sections: [
        {
          id: 'a',
          questions: [
            {
              cardId: 11,
              sectionId: 'a',
              type: 'mcq',
              prompt: 'Q11',
              options: ['x', 'y'],
              answerIndex: 1,
            },
            {
              cardId: 12,
              sectionId: 'a',
              type: 'mcq',
              prompt: 'Q12',
              options: ['x', 'y'],
              answerIndex: 0,
            },
            {
              cardId: 13,
              sectionId: 'a',
              type: 'mcq',
              prompt: 'Q13',
              options: ['x', 'y'],
              answerIndex: 0,
            },
          ],
        },
      ],
    }
    const endsAtMs = Date.parse('2026-12-02T12:00:00Z')
    const graded = buildAttemptReview({
      status: 'expired',
      config,
      paper,
      answers: [
        { cardId: 11, value: 1, savedAtMs: endsAtMs - 1000 }, // right
        { cardId: 12, value: 1, savedAtMs: endsAtMs - 1000 }, // wrong
        { cardId: 13, value: 0, savedAtMs: endsAtMs + 5000 }, // right, but too late to score
      ],
      endsAtMs,
    })
    const missed = collectMissedPractice(graded)
    expect(missed.cards).toEqual([
      { cardId: 12, sectionId: 'a', reason: 'wrong' },
      { cardId: 13, sectionId: 'a', reason: 'late' },
    ])
    expect(missed.counts).toEqual({ wrong: 1, blank: 0, late: 1 })
  })
})

describe('capPracticeCards', () => {
  it('keeps the order, drops repeats and reports the total before the cap', () => {
    expect(capPracticeCards([4, 2, 4, 9])).toEqual({ cardIds: [4, 2, 9], total: 3, capped: false })
    const ids = Array.from({ length: MAX_MISSED_PRACTICE_CARDS + 1 }, (_, i) => i + 1)
    const capped = capPracticeCards(ids)
    expect(capped.cardIds).toHaveLength(MAX_MISSED_PRACTICE_CARDS)
    expect(capped.total).toBe(MAX_MISSED_PRACTICE_CARDS + 1)
    expect(capped.capped).toBe(true)
  })
})

describe('partitionPracticeCards', () => {
  const now = Date.parse('2026-12-02T12:00:00Z')

  it('offers only the cards the queue would take, naming why for the rest', () => {
    const out = partitionPracticeCards(
      [1, 2, 3, 4, 5, 6],
      [
        { id: 1, suspended: false, buryUntil: null },
        { id: 2, suspended: true, buryUntil: null },
        { id: 3, suspended: false, buryUntil: '2026-12-05T00:00:00.000Z' },
        { id: 4, suspended: false, buryUntil: '2026-12-01T00:00:00.000Z' },
        { id: 5, suspended: false, buryUntil: null },
      ],
      now,
    )
    expect(out.cardIds).toEqual([1, 4, 5])
    expect(out.unavailable).toEqual([
      { cardId: 2, reason: 'suspended' },
      { cardId: 3, reason: 'buried' },
      { cardId: 6, reason: 'missing' },
    ])
  })

  it('is empty, not broken, when there is nothing missed', () => {
    expect(partitionPracticeCards([], [], now)).toEqual({ cardIds: [], unavailable: [] })
  })
})

describe('a capped practice list always names at least one card', () => {
  /**
   * The review line that says "the first {count} of {total}" only renders when
   * `capped` is true. Its Arabic zero branch would read as nonsense, so this
   * pins the fact that makes that branch unreachable: `capped` is
   * `unique.length > cardIds.length` and `cardIds` is the first
   * MAX_MISSED_PRACTICE_CARDS of the unique list, so a capped list always holds
   * MAX_MISSED_PRACTICE_CARDS cards, never zero.
   */
  it('never capped with an empty list, for any number of misses', () => {
    for (let n = 0; n <= MAX_MISSED_PRACTICE_CARDS * 2; n += 1) {
      const ids = Array.from({ length: n }, (_, i) => i + 1)
      const capped = capPracticeCards(ids)
      if (capped.capped) {
        expect(capped.cardIds.length).toBe(MAX_MISSED_PRACTICE_CARDS)
        expect(capped.cardIds.length).toBeGreaterThan(0)
      } else {
        expect(capped.cardIds.length).toBe(n)
      }
    }
  })

  it('the cap constant is a positive number of cards', () => {
    expect(MAX_MISSED_PRACTICE_CARDS).toBeGreaterThan(0)
  })
})
