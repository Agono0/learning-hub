/**
 * A question with no key is refused, never guessed (ARE-056 rule 1).
 *
 * Two sites carry the rule and both are exercised here, because a single-site
 * fix would leave one consumer keeping the defect:
 * - build time, `buildPaper`, which every consumer passes through: the sitting
 *   opens through the attempt repo (packages/db/src/repos/exam-profiles.ts) and
 *   a pack is sealed through the packs handler;
 * - grading time, `gradePaper`, the second line for a paper that reached the
 *   grader some other way: a fixture, a migration, another caller.
 *
 * The behaviour under test: a refused question is NOT ANSWERED, NOT WRONG and
 * DEDUCTS NOTHING (ARE-042 rule 3), and the result NAMES the question.
 */
import { describe, expect, it } from 'vitest'
import {
  buildPaper,
  gradePaper,
  type ExamAnswerRecord,
  type ExamPaper,
  type ExamPaperQuestion,
  type ExamPoolCard,
  type ExamProfileConfig,
} from '../src/exam-profiles'

const card = (id: number, type: string, over: Partial<ExamPoolCard> = {}): ExamPoolCard => ({
  id,
  type,
  prompt: `Q${id}`,
  ...over,
})

const mcq = (id: number, answerIndex = 1): ExamPoolCard =>
  card(id, 'mcq', { options: ['A', 'B', 'C'], answerIndex })

/** A choice card with options but no option index: nothing to grade against. */
const keylessMcq = (id: number): ExamPoolCard => card(id, 'mcq', { options: ['A', 'B', 'C'] })

/** A typed card with no accepted answers: nothing to grade against. */
const keylessTyped = (id: number): ExamPoolCard => card(id, 'typein')

const typed = (id: number, accepted: string[]): ExamPoolCard => card(id, 'typein', { accepted })

const profile = (over: Partial<ExamProfileConfig> = {}): ExamProfileConfig => ({
  timing: { totalMinutes: 30, allowPause: false, randomSectionOrder: false },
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

/** A one-section paper literal, for the papers buildPaper now refuses to make. */
const paperOf = (questions: ExamPaperQuestion[]): ExamPaper => ({
  seed: 1,
  order: ['s'],
  sections: [{ id: 's', questions }],
  report: { seed: 1, sections: [], clean: true, summary: '' },
})

const answer = (
  cardId: number,
  value: string | number | null,
  savedAtMs = 999_000,
): ExamAnswerRecord => ({
  cardId,
  value,
  savedAtMs,
})

const endsAtMs = 1_000_000

describe('build time: a keyless question never becomes a paper (ARE-056 rule 1)', () => {
  const poolWithKeylessTyped = [mcq(1), mcq(2), keylessTyped(103)]

  it('refuses to build, and names the card and its section', () => {
    expect(() => buildPaper(profile(), poolWithKeylessTyped, { seed: 1, sourceCount: 1 })).toThrow(
      /Assembly failed: keyless_question \(card 103 in written\)/,
    )
  })

  it('refuses to build on the packs consumer too, which asks to scale rather than refuse', () => {
    // The packs handler builds with smallPool 'scale' (a small pool is scaled, not
    // refused), so the keyless refusal must not be short-circuited by that mode.
    expect(() =>
      buildPaper(profile(), poolWithKeylessTyped, { seed: 1, sourceCount: 1, smallPool: 'scale' }),
    ).toThrow(/Assembly failed: keyless_question \(card 103 in written\)/)
  })

  it('refuses a choice question with options but no option index', () => {
    expect(() =>
      buildPaper(profile(), [keylessMcq(7), keylessMcq(8), typed(101, ['x'])], {
        seed: 2,
        sourceCount: 1,
      }),
    ).toThrow(/Assembly failed: keyless_question \(card (7|8) in choice\)/)
  })

  it('still builds when the keyless card is in the pool but not on the paper', () => {
    // A keyless card of a type the mix excludes never reaches a question, so it is
    // not the paper's problem. Refusing here would break every mixed deck.
    const pool = [mcq(1), mcq(2), typed(101, ['x']), card(900, 'basic')]
    const paper = buildPaper(profile(), pool, { seed: 3, sourceCount: 1 })
    expect(paper.sections[0].questions).toHaveLength(2)
    expect(paper.sections[1].questions).toHaveLength(1)
  })
})

describe('grading time: the second line for a paper built elsewhere', () => {
  const questions: ExamPaperQuestion[] = [
    {
      cardId: 1,
      sectionId: 's',
      type: 'mcq',
      prompt: 'Q1',
      options: ['A', 'B', 'C'],
      answerIndex: 1,
    },
    {
      cardId: 2,
      sectionId: 's',
      type: 'mcq',
      prompt: 'Q2',
      options: ['A', 'B', 'C'],
      answerIndex: 1,
    },
    // No key of any kind: the card's accepted list is empty and it has no options.
    { cardId: 3, sectionId: 's', type: 'typein', prompt: 'Q3' },
  ]

  it('names the refused question and marks its line refused, not answered', () => {
    const paper = paperOf(questions)
    const graded = gradePaper(
      profile(),
      paper,
      [answer(1, 1), answer(2, 0), answer(3, 'anything')],
      {
        endsAtMs,
        deckPolicy: 'strict',
      },
    )
    expect(graded.refused).toEqual([
      { cardId: 3, sectionId: 's', type: 'typein', reason: 'keyless_question' },
    ])
    const refusedLine = graded.lines.find((l) => l.cardId === 3)
    expect(refusedLine).toMatchObject({
      answered: false,
      correct: false,
      refused: 'keyless_question',
    })
  })

  it('deducts nothing for a refused question the learner answered', () => {
    // Negative marking is on, one answer is wrong and the refused question was
    // answered too. If the refusal left it "answered", the deduction would double.
    const penalised = profile({
      scoring: { ...profile().scoring, negativeFraction: 0.5 },
    })
    const paper = paperOf(questions)
    const graded = gradePaper(
      penalised,
      paper,
      [answer(1, 1), answer(2, 0), answer(3, 'anything')],
      { endsAtMs, deckPolicy: 'strict' },
    )
    expect(graded.score.perSection[0]?.gross).toBe(1)
    expect(graded.score.perSection[0]?.deductions).toBe(0.5)
    expect(graded.score.points).toBe(0.5)
    // The refused question stays in the paper's maximum: it was asked, it just
    // could not be graded, so the paper's denominator does not shrink.
    expect(graded.score.maxPoints).toBe(3)
  })

  it('scores a refused question exactly as an unanswered one', () => {
    const penalised = profile({
      scoring: { ...profile().scoring, negativeFraction: 0.5 },
    })
    const paper = paperOf(questions)
    const withAnswer = gradePaper(penalised, paper, [answer(1, 1), answer(2, 0), answer(3, 'x')], {
      endsAtMs,
      deckPolicy: 'strict',
    })
    const withoutAnswer = gradePaper(penalised, paper, [answer(1, 1), answer(2, 0)], {
      endsAtMs,
      deckPolicy: 'strict',
    })
    expect(withAnswer.score).toEqual(withoutAnswer.score)
  })

  it('refuses a choice question with options but no option index', () => {
    const paper = paperOf([
      { cardId: 4, sectionId: 's', type: 'mcq', prompt: 'Q4', options: ['A', 'B'] },
      { cardId: 5, sectionId: 's', type: 'mcq', prompt: 'Q5', options: ['A', 'B'], answerIndex: 0 },
    ])
    const graded = gradePaper(profile(), paper, [answer(4, 0), answer(5, 0)], {
      endsAtMs,
      deckPolicy: 'strict',
    })
    expect(graded.refused.map((r) => r.cardId)).toEqual([4])
    expect(graded.score.points).toBe(1)
    expect(graded.score.perSection[0]?.deductions).toBe(0)
  })

  it('reports no refusal on a paper where every question has a key', () => {
    const paper = paperOf([
      { cardId: 6, sectionId: 's', type: 'mcq', prompt: 'Q6', options: ['A', 'B'], answerIndex: 1 },
      { cardId: 7, sectionId: 's', type: 'typein', prompt: 'Q7', accepted: ['الكتاب'] },
    ])
    const graded = gradePaper(profile(), paper, [answer(6, 1), answer(7, 'الكتاب')], {
      endsAtMs,
      deckPolicy: 'strict',
    })
    expect(graded.refused).toEqual([])
    expect(graded.score.points).toBe(2)
  })
})
