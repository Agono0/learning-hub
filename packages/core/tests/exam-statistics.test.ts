/**
 * Exam statistics (spec 24/11 ARE-142 to ARE-146).
 *
 * The behaviour these pin, in the order it matters:
 *  - every number is read off the stored sittings, so a topic's accuracy is the
 *    questions answered right over the questions asked, never a second count;
 *  - a topic under the confidence floor is marked, not shown as a number, and a
 *    single sitting has no trend to draw (a point without a line);
 *  - a question missed twice is a pattern and appears, a question missed once
 *    does not (ARE-144 rule 3);
 *  - a running sitting is counted and kept out of the figures, because it has
 *    no result yet;
 *  - no sitting at all is a stated empty state, not a page of zeros.
 */
import { describe, expect, it } from 'vitest'
import {
  TOPIC_CONFIDENCE_MIN,
  buildExamStatistics,
  type StatisticsSittingInput,
} from '../src/exam-profiles'
import type { ExamAnswerRecord, ExamPaper, ExamProfileConfig } from '../src/exam-profiles'

const config = (): ExamProfileConfig => ({
  timing: { totalMinutes: 60, allowPause: false, randomSectionOrder: false },
  scoring: {
    pointsPerQuestion: 1,
    negativeFraction: 0,
    partialCredit: 'none',
    sectionWeights: null,
    passFraction: 0.5,
    bands: [{ nameEn: 'Pass', nameAr: 'ناجح', from: 0.5, to: 1 }],
  },
  sections: [
    {
      id: 'grammar',
      nameEn: 'Grammar',
      nameAr: 'القواعد',
      count: 12,
      minutes: 20,
      mix: [{ type: 'mcq', weight: 1 }],
      lockOnLeave: false,
    },
    {
      id: 'reading',
      nameEn: 'Reading',
      nameAr: 'القراءة',
      count: 3,
      minutes: null,
      mix: [{ type: 'mcq', weight: 1 }],
      lockOnLeave: false,
    },
  ],
})

const question = (cardId: number, sectionId: string) => ({
  cardId,
  sectionId,
  type: 'mcq',
  prompt: `Q${cardId}`,
  options: ['x', 'y'],
  answerIndex: 0,
})

/** The same paper in every sitting: 12 grammar questions (1-12), 3 reading (13-15). */
const paper = (): ExamPaper => ({
  seed: 11,
  order: ['grammar', 'reading'],
  sections: [
    {
      id: 'grammar',
      questions: Array.from({ length: 12 }, (_, i) => question(i + 1, 'grammar')),
    },
    { id: 'reading', questions: [13, 14, 15].map((id) => question(id, 'reading')) },
  ],
  report: { sections: [], totalQuestions: 15 } as unknown as ExamPaper['report'],
})

const ALL_CARDS = Array.from({ length: 15 }, (_, i) => i + 1)

/** Answers for one sitting: a card in `wrong` is answered wrong, one in `blank` not at all. */
function answers(wrong: readonly number[], blank: readonly number[] = []): ExamAnswerRecord[] {
  return ALL_CARDS.filter((cardId) => !blank.includes(cardId)).map((cardId) => ({
    cardId,
    value: wrong.includes(cardId) ? 1 : 0,
    savedAtMs: 5_000,
  }))
}

/** One closed sitting with the score a real submit would have written. */
function sitting(
  id: number,
  startedAt: string,
  wrong: readonly number[],
  over: Partial<StatisticsSittingInput> = {},
): StatisticsSittingInput {
  const grammarCorrect = 12 - wrong.filter((c) => c <= 12).length
  const readingCorrect = 3 - wrong.filter((c) => c > 12).length
  const correct = grammarCorrect + readingCorrect
  return {
    id,
    startedAt,
    status: 'submitted',
    endsAt: '2026-12-01T12:00:00.000Z',
    submittedAt: startedAt,
    config: config(),
    paper: paper(),
    answers: answers(wrong),
    fraction: Math.round((correct / 15) * 1000) / 1000,
    passed: correct / 15 >= 0.5,
    perSection: [
      { id: 'grammar', fraction: Math.round((grammarCorrect / 12) * 1000) / 1000 },
      { id: 'reading', fraction: Math.round((readingCorrect / 3) * 1000) / 1000 },
    ],
    ...over,
  }
}

/** Three sittings: grammar improves 6 -> 8 -> 9 right, reading 1 -> 2 -> 2. */
const threeSittings = () => [
  sitting(1, '2026-11-01T09:00:00.000Z', [7, 8, 9, 10, 11, 12, 14, 15]),
  sitting(2, '2026-11-08T09:00:00.000Z', [9, 10, 11, 12, 15]),
  sitting(3, '2026-11-15T09:00:00.000Z', [10, 11, 12, 14]),
]

describe('buildExamStatistics', () => {
  it('states an empty result instead of zeros when nothing has been sat', () => {
    const stats = buildExamStatistics([])
    expect(stats.state).toBe('no_sittings')
    expect(stats.closedSittings).toBe(0)
    expect(stats.topics).toEqual([])
    expect(stats.repeated.items).toEqual([])
    expect(stats.trend.comparable).toBe(false)
    expect(stats.trend.overallDelta).toBeNull()
    expect(stats.weakestTopicId).toBeNull()
  })

  it('adds per-topic accuracy from the stored sittings, traceable to each one', () => {
    const stats = buildExamStatistics(threeSittings())
    expect(stats.state).toBe('ready')
    expect(stats.closedSittings).toBe(3)
    const grammar = stats.topics.find((t) => t.id === 'grammar')!
    // 6 + 8 + 9 right of 12 + 12 + 12 asked.
    expect(grammar.questions).toBe(36)
    expect(grammar.correct).toBe(23)
    expect(grammar.accuracy).toBe(0.639)
    expect(grammar.lowConfidence).toBe(false)
    expect(grammar.sittings).toBe(3)
    expect(grammar.bySitting.map((line) => line.attemptId)).toEqual([1, 2, 3])
    expect(grammar.bySitting.map((line) => line.correct)).toEqual([6, 8, 9])
    // The stored score of the newest sitting, not a recomputed one.
    expect(grammar.latestFraction).toBe(0.75)
  })

  it('marks a topic with fewer than the confidence floor instead of showing a number', () => {
    const stats = buildExamStatistics(threeSittings())
    const reading = stats.topics.find((t) => t.id === 'reading')!
    expect(reading.questions).toBe(9)
    expect(reading.questions).toBeLessThan(TOPIC_CONFIDENCE_MIN)
    expect(reading.lowConfidence).toBe(true)
    // The number is still there for a caller that wants it; the screen decides.
    expect(reading.accuracy).toBe(0.556)
  })

  it('ranks the weakest confident topic with the shared weakness radar', () => {
    const stats = buildExamStatistics(threeSittings())
    // Reading is weaker but below the floor, so it is not ranked: grammar is.
    expect(stats.weakestTopicId).toBe('grammar')
  })

  it('lists the questions missed in more than one sitting, most-missed first', () => {
    const stats = buildExamStatistics(threeSittings())
    expect(stats.repeated.items.map((item) => item.cardId)).toEqual([10, 11, 12, 9, 14, 15])
    expect(stats.repeated.total).toBe(6)
    expect(stats.repeated.capped).toBe(false)
    const card10 = stats.repeated.items.find((item) => item.cardId === 10)!
    expect(card10.missedIn).toEqual([1, 2, 3])
    expect(card10.askedIn).toBe(3)
    expect(card10.sectionId).toBe('grammar')
    expect(card10.prompt).toBe('Q10')
    // Q7 was missed once: a mistake, not a pattern.
    expect(stats.repeated.items.some((item) => item.cardId === 7)).toBe(false)
  })

  it('counts an unanswered question as a miss, like a wrong one', () => {
    // Card 10 is left blank in the first sitting and answered wrong in the
    // second, so it is missed twice: a blank is a miss, never a neutral answer.
    const first = sitting(1, '2026-11-01T09:00:00.000Z', [9], {
      answers: answers([9], [10]),
    })
    const second = sitting(2, '2026-11-08T09:00:00.000Z', [10])
    const stats = buildExamStatistics([first, second])
    const card10 = stats.repeated.items.find((item) => item.cardId === 10)
    expect(card10?.missedIn).toEqual([1, 2])
    expect(stats.topics.find((t) => t.id === 'grammar')!.answered).toBe(23)
  })

  it('draws a trend from two closed sittings and says a single one has none', () => {
    const one = buildExamStatistics(threeSittings().slice(0, 1))
    expect(one.trend.points).toHaveLength(1)
    expect(one.trend.comparable).toBe(false)
    expect(one.trend.overallDelta).toBeNull()

    const three = buildExamStatistics(threeSittings())
    expect(three.trend.points.map((p) => p.fraction)).toEqual([0.467, 0.667, 0.733])
    expect(three.trend.comparable).toBe(true)
    // Latest minus the one before it, on the exam's own score scale.
    expect(three.trend.overallDelta).toBeCloseTo(0.066, 3)
    expect(three.sittings.map((s) => s.attemptId)).toEqual([1, 2, 3])
  })

  it('counts a running sitting and leaves it out of the figures', () => {
    const running = sitting(4, '2026-11-20T09:00:00.000Z', [1, 2, 3], {
      status: 'running',
      fraction: null,
      passed: null,
      perSection: [],
    })
    const stats = buildExamStatistics([...threeSittings(), running])
    expect(stats.runningSittings).toBe(1)
    expect(stats.closedSittings).toBe(3)
    expect(stats.sittings.map((s) => s.attemptId)).toEqual([1, 2, 3])
    expect(stats.topics.find((t) => t.id === 'grammar')!.questions).toBe(36)
  })

  it('names a section from the newest sitting, so a rename reads as it is now', () => {
    const renamed = sitting(3, '2026-11-15T09:00:00.000Z', [10, 11, 12, 14])
    renamed.config = {
      ...config(),
      sections: config().sections.map((s) =>
        s.id === 'grammar' ? { ...s, nameEn: 'Grammar and usage' } : s,
      ),
    }
    const stats = buildExamStatistics([...threeSittings().slice(0, 2), renamed])
    expect(stats.topics.find((t) => t.id === 'grammar')!.nameEn).toBe('Grammar and usage')
  })
})
