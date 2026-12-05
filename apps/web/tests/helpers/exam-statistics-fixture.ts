/**
 * Test fixture for the exam statistics screen (spec 24/11 ARE-142 to ARE-146).
 *
 * Three closed sittings of one paper: grammar improves 6 -> 8 -> 9 right of 12,
 * reading stays at 1 -> 2 -> 2 right of 3. Cards 10, 11 and 12 are missed in all
 * three sittings, 9, 14 and 15 in two, and 7 once, so the screen has a repeated
 * pattern, a single-miss case that must not appear, a topic above the confidence
 * floor and one below it.
 */
import {
  buildExamStatistics,
  type ExamStatistics,
  type ExamAnswerRecord,
  type ExamPaper,
  type ExamProfileConfig,
  type StatisticsSittingInput,
} from '@learning-hub/core/exam-profiles'

export const STATISTICS_CONFIG = (): ExamProfileConfig => ({
  timing: { totalMinutes: 60, allowPause: false, randomSectionOrder: false },
  scoring: {
    pointsPerQuestion: 1,
    negativeFraction: 0,
    partialCredit: 'none',
    sectionWeights: null,
    passFraction: 0.5,
    bands: [
      { nameEn: 'Fail', nameAr: 'راسب', from: 0, to: 0.5 },
      { nameEn: 'Pass', nameAr: 'ناجح', from: 0.5, to: 1 },
    ],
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
  prompt: `Question ${cardId}`,
  options: ['right', 'wrong'],
  answerIndex: 0,
})

const paper = (): ExamPaper => ({
  seed: 11,
  order: ['grammar', 'reading'],
  sections: [
    { id: 'grammar', questions: Array.from({ length: 12 }, (_, i) => question(i + 1, 'grammar')) },
    { id: 'reading', questions: [13, 14, 15].map((id) => question(id, 'reading')) },
  ],
  report: { sections: [], totalQuestions: 15 } as unknown as ExamPaper['report'],
})

const CARDS = Array.from({ length: 15 }, (_, i) => i + 1)

function sitting(id: number, startedAt: string, wrong: number[]): StatisticsSittingInput {
  const grammarCorrect = 12 - wrong.filter((c) => c <= 12).length
  const readingCorrect = 3 - wrong.filter((c) => c > 12).length
  const correct = grammarCorrect + readingCorrect
  const answers: ExamAnswerRecord[] = CARDS.map((cardId) => ({
    cardId,
    value: wrong.includes(cardId) ? 1 : 0,
    savedAtMs: 5_000,
  }))
  return {
    id,
    startedAt,
    status: 'submitted',
    endsAt: '2026-12-01T12:00:00.000Z',
    submittedAt: startedAt,
    config: STATISTICS_CONFIG(),
    paper: paper(),
    answers,
    fraction: Math.round((correct / 15) * 1000) / 1000,
    passed: correct / 15 >= 0.5,
    perSection: [
      { id: 'grammar', fraction: Math.round((grammarCorrect / 12) * 1000) / 1000 },
      { id: 'reading', fraction: Math.round((readingCorrect / 3) * 1000) / 1000 },
    ],
  }
}

/** Three closed sittings. */
export const THREE_SITTINGS = (): StatisticsSittingInput[] => [
  sitting(1, '2026-11-01T09:00:00.000Z', [7, 8, 9, 10, 11, 12, 14, 15]),
  sitting(2, '2026-11-08T09:00:00.000Z', [9, 10, 11, 12, 15]),
  sitting(3, '2026-11-15T09:00:00.000Z', [10, 11, 12, 14]),
]

/** The ready state: three closed sittings. */
export const statisticsFixture = (): ExamStatistics => buildExamStatistics(THREE_SITTINGS())

/** The single-sitting state: one point, no line. */
export const singleSittingFixture = (): ExamStatistics =>
  buildExamStatistics(THREE_SITTINGS().slice(0, 1))

/** The empty state: nothing closed yet. */
export const emptyStatisticsFixture = (): ExamStatistics => buildExamStatistics([])
