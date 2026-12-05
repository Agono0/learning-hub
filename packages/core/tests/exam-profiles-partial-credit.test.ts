/**
 * A profile that asks for per-part credit cannot be honoured by the paper.
 *
 * Partial credit is NOT IMPLEMENTED: `gradePaper` emits one part per question
 * (`correctParts: correct ? 1 : 0`, `totalParts: 1`), so a `per_part` profile is
 * graded all-or-nothing and the setting changes nothing. A configuration that
 * cannot be honoured is refused at build time rather than silently graded as if
 * it said `none` (ARE-042 rule 3).
 *
 * The three cases pin the refusal, its position, and the gap it stands for:
 *  - the guard fires for `per_part` and the same profile with `none` still builds,
 *    so the guard is what refused, not the pool;
 *  - it fires before assembly runs, so a paper that could not be filled either way
 *    reports the profile's rule and not the pool's shortfall;
 *  - grading a hand-built paper under `per_part` throws a typed refusal rather
 *    than scoring it all-or-nothing: no production path builds its own paper, so
 *    this is a programming error, and a fixture or migration that does will fail
 *    loudly at the first grade.
 */
import { describe, expect, it } from 'vitest'
import {
  buildPaper,
  gradePaper,
  PartialCreditNotImplementedError,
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

const profile = (
  partialCredit: 'none' | 'per_part',
  over: Partial<ExamProfileConfig> = {},
): ExamProfileConfig => ({
  timing: { totalMinutes: 30, allowPause: false, randomSectionOrder: false },
  scoring: {
    pointsPerQuestion: 1,
    negativeFraction: 0,
    partialCredit,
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
      count: 2,
      minutes: null,
      mix: [{ type: 'mcq', weight: 1 }],
      lockOnLeave: false,
    },
    {
      id: 'written',
      nameEn: 'Written',
      nameAr: 'مكتوب',
      count: 1,
      minutes: null,
      mix: [{ type: 'typein', weight: 1 }],
      lockOnLeave: false,
    },
  ],
  ...over,
})

const pool: ExamPoolCard[] = [mcq(1), mcq(2), mcq(3), typed(101, ['الكتاب'])]

const answer = (
  cardId: number,
  value: string | number | null,
  savedAtMs = 0,
): ExamAnswerRecord => ({
  cardId,
  value,
  savedAtMs,
})

describe('a per-part profile is refused, not graded all-or-nothing', () => {
  it('refuses per_part at build time, and the same profile with none still builds', () => {
    expect(() => buildPaper(profile('per_part'), pool, { seed: 1, sourceCount: 1 })).toThrow(
      /partial_credit_not_implemented/,
    )
    expect(() => buildPaper(profile('per_part'), pool, { seed: 1, sourceCount: 1 })).toThrow(
      /per_part/,
    )

    // Control: the same pool, the same seed, only the rule differs.
    const built = buildPaper(profile('none'), pool, { seed: 1, sourceCount: 1 })
    expect(built.sections).toHaveLength(2)
  })

  it('refuses before assembly runs, so a short pool does not mask the profile rule', () => {
    // An empty pool fails assembly on its own; the profile rule must be reported
    // first, which is only true if the guard runs before the assembly check.
    expect(() =>
      buildPaper(profile('per_part'), [], { seed: 1, sourceCount: 1, smallPool: 'refuse' }),
    ).toThrow(/partial_credit_not_implemented/)
    expect(() =>
      buildPaper(profile('none'), [], { seed: 1, sourceCount: 1, smallPool: 'refuse' }),
    ).toThrow(/Assembly failed: (?!partial_credit_not_implemented)/)
  })

  it('throws a typed refusal when a hand-built paper is graded under per_part', () => {
    const paper = buildPaper(profile('none'), pool, { seed: 7, sourceCount: 1 })
    const answers = [
      answer(paper.sections[0].questions[0].cardId, 1),
      answer(paper.sections[0].questions[1].cardId, 0),
      answer(paper.sections[1].questions[0].cardId, 'الكتاب'),
    ]
    const opts = { endsAtMs: 1_000_000, deckPolicy: 'strict' as const }

    expect(() => gradePaper(profile('per_part'), paper, answers, opts)).toThrow(
      PartialCreditNotImplementedError,
    )

    let caught: unknown
    try {
      gradePaper(profile('per_part'), paper, answers, opts)
    } catch (err) {
      caught = err
    }
    expect((caught as PartialCreditNotImplementedError).code).toBe('partial_credit_not_implemented')
    expect((caught as Error).message).toMatch(/partial_credit_not_implemented/)

    // Control: the same paper under none still grades, so the throw is the config.
    const graded = gradePaper(profile('none'), paper, answers, opts)
    expect(graded.score.points).toBe(2)
  })
})
