/**
 * Building and grading a paper from a profile (spec 24/02 ARE-010 to ARE-012,
 * 24/03 ARE-024 to ARE-026, 24/04 ARE-040 to ARE-043).
 */
import { describe, expect, it } from 'vitest'
import {
  buildPaper,
  gradePaper,
  publicPaper,
  type ExamAnswerRecord,
  type ExamPoolCard,
  type ExamProfileConfig,
} from '../src/exam-profiles'

const card = (id: number, type: string, over: Partial<ExamPoolCard> = {}): ExamPoolCard => ({
  id,
  type,
  prompt: `Q${id}`,
  ...over,
})

const mcq = (id: number): ExamPoolCard =>
  card(id, 'mcq', { prompt: `Q${id}`, options: ['A', 'B', 'C'], answerIndex: 1 })

const typed = (id: number, accepted: string[]): ExamPoolCard =>
  card(id, 'typein', { prompt: `Q${id}`, accepted })

const profile = (over: Partial<ExamProfileConfig> = {}): ExamProfileConfig => ({
  timing: { totalMinutes: 30, allowPause: false, randomSectionOrder: false },
  scoring: {
    pointsPerQuestion: 1,
    negativeFraction: 0,
    partialCredit: 'none',
    sectionWeights: null,
    passFraction: 0.5,
    bands: [
      { nameEn: 'Below', nameAr: 'أقل', from: 0, to: 0.5 },
      { nameEn: 'Pass', nameAr: 'ناجح', from: 0.5, to: 1 },
    ],
  },
  sections: [
    {
      id: 'choice',
      nameEn: 'Choice',
      nameAr: 'اختيار',
      count: 4,
      minutes: null,
      mix: [{ type: 'mcq', weight: 1 }],
      lockOnLeave: false,
    },
    {
      id: 'written',
      nameEn: 'Written',
      nameAr: 'مكتوب',
      count: 2,
      minutes: null,
      mix: [{ type: 'typein', weight: 1 }],
      lockOnLeave: false,
    },
  ],
  ...over,
})

const pool: ExamPoolCard[] = [
  ...[1, 2, 3, 4, 5, 6].map(mcq),
  typed(101, ['الكتاب']),
  typed(102, ['مدرسة']),
  typed(103, ['قلم']),
]

describe('building a paper (ARE-010 to ARE-012)', () => {
  it('is deterministic for one seed', () => {
    const a = buildPaper(profile(), pool, { seed: 42, sourceCount: 1 })
    const b = buildPaper(profile(), pool, { seed: 42, sourceCount: 1 })
    expect(a.sections).toEqual(b.sections)
    expect(a.order).toEqual(b.order)
  })

  it('asks for the profile counts and never repeats a card', () => {
    const paper = buildPaper(profile(), pool, { seed: 7, sourceCount: 1 })
    const counts = Object.fromEntries(paper.sections.map((s) => [s.id, s.questions.length]))
    expect(counts).toEqual({ choice: 4, written: 2 })
    const ids = paper.sections.flatMap((s) => s.questions.map((q) => q.cardId))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('refuses a pool that is too small, naming the section', () => {
    expect(() => buildPaper(profile(), [mcq(1), mcq(2)], { seed: 1, sourceCount: 1 })).toThrow(
      /pool_too_small \(choice\)/,
    )
  })

  it('scales down when asked and reports the deviation', () => {
    const paper = buildPaper(profile(), [mcq(1), mcq(2), typed(101, ['x']), typed(102, ['y'])], {
      seed: 3,
      sourceCount: 1,
      smallPool: 'scale',
    })
    expect(paper.sections[0].questions).toHaveLength(2)
    expect(paper.report.clean).toBe(false)
    expect(paper.report.sections[0].deviations[0]).toContain('Scaled down')
  })

  it('never exposes the answer key to the sitting', () => {
    const paper = buildPaper(profile(), pool, { seed: 5, sourceCount: 1 })
    const shown = publicPaper(paper)
    for (const section of shown.sections) {
      for (const question of section.questions) {
        expect(question).not.toHaveProperty('answerIndex')
        expect(question).not.toHaveProperty('accepted')
      }
    }
  })
})

describe('grading a paper (ARE-040 to ARE-043, ARE-026)', () => {
  const endsAtMs = 1_000_000
  const paper = buildPaper(profile(), pool, { seed: 11, sourceCount: 1 })
  const choiceIds = paper.sections[0].questions.map((q) => q.cardId)
  const writtenIds = paper.sections[1].questions.map((q) => q.cardId)

  const answer = (
    cardId: number,
    value: string | number | null,
    savedAtMs = endsAtMs - 1000,
  ): ExamAnswerRecord => ({ cardId, value, savedAtMs })

  it('scores choice questions by option index', () => {
    const answers = [
      answer(choiceIds[0], 1),
      answer(choiceIds[1], 1),
      answer(choiceIds[2], 0),
      answer(choiceIds[3], null),
      answer(writtenIds[0], 'لا شيء'),
      answer(writtenIds[1], ''),
    ]
    const graded = gradePaper(profile(), paper, answers, { endsAtMs, deckPolicy: 'strict' })
    expect(graded.score.perSection[0].score).toBe(2)
    expect(graded.score.points).toBe(2)
    expect(graded.score.maxPoints).toBe(6)
    expect(graded.score.fraction).toBe(0.333)
    expect(graded.score.passed).toBe(false)
    expect(graded.lines).toHaveLength(6)
    // A null answer and an empty string are both unanswered, never wrong-but-answered.
    expect(graded.lines.filter((l) => l.answered)).toHaveLength(4)
  })

  it('accepts an Arabic answer under the deck policy', () => {
    const written = paper.sections[1].questions
    const withMarks = (text: string) => `${text.slice(0, 1)}\u064E${text.slice(1)}`
    const answers = [
      ...choiceIds.map((id) => answer(id, 1)),
      answer(written[0].cardId, withMarks(written[0].accepted?.[0] ?? '')),
      answer(written[1].cardId, (written[1].accepted?.[0] ?? '').replace('\u0629', '\u0647')),
    ]
    const loose = gradePaper(profile(), paper, answers, {
      endsAtMs,
      deckPolicy: 'ignore-diacritics-and-hamza',
    })
    expect(loose.lines.filter((l) => l.correct)).toHaveLength(6)
    expect(loose.score.passed).toBe(true)
    expect(loose.score.band?.nameEn).toBe('Pass')

    // Strict keeps the marks and the teh marbuta: the marked answer fails, the plain one passes.
    const strict = gradePaper(profile(), paper, answers, { endsAtMs, deckPolicy: 'strict' })
    expect(strict.score.points).toBe(5)
    expect(strict.lines.at(-1)?.policyApplied).toBe('strict')
  })

  it('keeps late answers out of the score without losing them', () => {
    const answers = [
      answer(choiceIds[0], 1),
      answer(choiceIds[1], 1, endsAtMs + 5000),
      answer(choiceIds[2], 1),
      answer(choiceIds[3], 1),
      answer(writtenIds[0], paper.sections[1].questions[0].accepted?.[0] ?? ''),
      answer(writtenIds[1], paper.sections[1].questions[1].accepted?.[0] ?? ''),
    ]
    const graded = gradePaper(profile(), paper, answers, { endsAtMs, deckPolicy: 'strict' })
    expect(graded.excludedCardIds).toEqual([choiceIds[1]])
    expect(graded.score.points).toBe(5)
  })

  it('never subtracts for an unanswered question', () => {
    const penalised = profile({
      scoring: { ...profile().scoring, negativeFraction: 0.5 },
    })
    const answers = [answer(choiceIds[0], 1), answer(choiceIds[1], 0), answer(choiceIds[2], 0)]
    const graded = gradePaper(penalised, paper, answers, { endsAtMs, deckPolicy: 'strict' })
    // One right and two wrong: a point earned, one point deducted, nothing for unanswered.
    expect(graded.score.points).toBe(0)
    expect(graded.score.perSection[0].deductions).toBe(1)
  })
})
