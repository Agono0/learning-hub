/** Review of a closed sitting (spec 24/04, 24/31). */
import { describe, expect, it } from 'vitest'
import {
  buildAttemptReview,
  RunningSittingError,
  type ExamPaper,
  type ExamProfileConfig,
} from '../src/exam-profiles'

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
      count: 2,
      minutes: null,
      mix: [{ type: 'mcq', weight: 1 }],
      lockOnLeave: false,
    },
    {
      id: 'b',
      nameEn: 'B',
      nameAr: 'ب',
      count: 1,
      minutes: null,
      mix: [{ type: 'typed', weight: 1 }],
      lockOnLeave: false,
    },
  ],
}

const paper = (order: string[]): ExamPaper => ({
  seed: 1,
  order,
  report: {} as ExamPaper['report'],
  sections: [
    {
      id: 'a',
      questions: [
        {
          cardId: 1,
          sectionId: 'a',
          type: 'mcq',
          prompt: 'Q1',
          options: ['x', 'y'],
          answerIndex: 1,
        },
        {
          cardId: 2,
          sectionId: 'a',
          type: 'mcq',
          prompt: 'Q2',
          options: ['x', 'y'],
          answerIndex: 0,
        },
      ],
    },
    {
      id: 'b',
      questions: [{ cardId: 3, sectionId: 'b', type: 'typed', prompt: 'Q3', accepted: ['كتاب'] }],
    },
  ],
})

const ENDS = Date.parse('2026-12-02T12:00:00Z')
const ans = (cardId: number, value: string | number | null, savedAtMs = ENDS - 1000) => ({
  cardId,
  value,
  savedAtMs,
})

describe('buildAttemptReview', () => {
  it('refuses a running sitting so the key cannot leak', () => {
    expect(() =>
      buildAttemptReview({
        status: 'running',
        config,
        paper: paper(['a', 'b']),
        answers: [],
        endsAtMs: ENDS,
      }),
    ).toThrow(RunningSittingError)
  })

  it('shows what was asked, given, and accepted, per question', () => {
    const r = buildAttemptReview({
      status: 'submitted',
      config,
      paper: paper(['a', 'b']),
      answers: [ans(1, 1), ans(2, 1), ans(3, 'كتاب')],
      endsAtMs: ENDS,
    })
    const [a, b] = r.sections
    expect(a!.lines[0]).toMatchObject({
      cardId: 1,
      given: 1,
      correct: true,
      correctIndex: 1,
      options: ['x', 'y'],
      accepted: [],
    })
    expect(a!.lines[1]).toMatchObject({ cardId: 2, given: 1, correct: false, correctIndex: 0 })
    expect(b!.lines[0]).toMatchObject({
      cardId: 3,
      correct: true,
      correctIndex: null,
      options: null,
      accepted: ['كتاب'],
    })
    expect([r.total, r.answered, r.correct]).toEqual([3, 3, 2])
  })

  it('keeps blank answers visible as unanswered, not wrong-by-guess', () => {
    const r = buildAttemptReview({
      status: 'submitted',
      config,
      paper: paper(['a', 'b']),
      answers: [ans(1, null)],
      endsAtMs: ENDS,
    })
    expect(r.sections[0]!.lines[0]).toMatchObject({ given: null, answered: false, correct: false })
    expect(r.answered).toBe(0)
  })

  it('follows the order the paper was presented in', () => {
    const r = buildAttemptReview({
      status: 'submitted',
      config,
      paper: paper(['b', 'a']),
      answers: [],
      endsAtMs: ENDS,
    })
    expect(r.sections.map((s) => s.id)).toEqual(['b', 'a'])
  })

  it('flags an answer that arrived after the end and keeps it out of the score', () => {
    const r = buildAttemptReview({
      status: 'expired',
      config,
      paper: paper(['a', 'b']),
      answers: [ans(1, 1), ans(2, 0, ENDS + 5000)],
      endsAtMs: ENDS,
    })
    expect(r.excluded).toBe(1)
    const late = r.sections[0]!.lines[1]!
    expect(late).toMatchObject({ excluded: true, given: 0, correct: false })
    expect(r.correct).toBe(1)
  })

  it('counts per section', () => {
    const r = buildAttemptReview({
      status: 'submitted',
      config,
      paper: paper(['a', 'b']),
      answers: [ans(1, 1)],
      endsAtMs: ENDS,
    })
    expect(r.sections.map((s) => [s.id, s.total, s.answered, s.correct])).toEqual([
      ['a', 2, 1, 1],
      ['b', 1, 0, 0],
    ])
  })
})
