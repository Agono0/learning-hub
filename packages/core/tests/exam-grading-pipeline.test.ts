import { describe, expect, it } from 'vitest'
import {
  type ExamKey,
  type ScoringRule,
  applyOverrides,
  canStartGrading,
  gradePaper,
  latestResultVersion,
  nextGradingState,
  nextResultVersion,
  planRegrade,
  regradeNote,
  toQuestionResults,
  validateOverride,
} from '../src/exam-sim/index'

const rule: ScoringRule = { pointsPerQuestion: 1, negativeFraction: 0, partialCredit: 'none' }
const perPart: ScoringRule = { ...rule, partialCredit: 'per_part' }

const choice = (optionId: string): ExamKey => ({ type: 'choice', optionId })

describe('grading states (ARE-040)', () => {
  it('walks submitted to grading to graded', () => {
    expect(nextGradingState('submitted', 'start')).toBe('grading')
    expect(nextGradingState('grading', 'finish')).toBe('graded')
  })

  it('keeps a failed run retryable', () => {
    expect(nextGradingState('grading', 'fail')).toBe('grading_failed')
    expect(canStartGrading('grading_failed')).toBe(true)
    expect(nextGradingState('grading_failed', 'start')).toBe('grading')
  })

  it('refuses to regrade a finished attempt by accident', () => {
    expect(canStartGrading('graded')).toBe(false)
    expect(() => nextGradingState('graded', 'start')).toThrow('grading cannot start from graded')
  })

  it('refuses to finish a run that never started', () => {
    expect(() => nextGradingState('submitted', 'finish')).toThrow(
      'grading cannot finish from submitted',
    )
  })
})

describe('grading a paper into rows (ARE-040 rule 4)', () => {
  it('grades each question and keeps its stable id', () => {
    const rows = gradePaper(
      [
        { stableId: 'q1', key: choice('a'), answer: { type: 'choice', optionId: 'a' } },
        { stableId: 'q2', key: choice('b'), answer: { type: 'choice', optionId: 'c' } },
        { stableId: 'q3', key: choice('d') },
      ],
      rule,
    )
    expect(rows.map((row) => row.stableId)).toEqual(['q1', 'q2', 'q3'])
    expect(rows.map((row) => row.outcome.correctParts)).toEqual([1, 0, 0])
    expect(rows.map((row) => row.outcome.answered)).toEqual([true, true, false])
  })
})

describe('teacher overrides (ARE-054)', () => {
  it('needs a reason and a credit that means something', () => {
    expect(validateOverride({ stableId: 'q1', credit: 'correct', reason: '' })).toBe(
      'reason is required',
    )
    expect(validateOverride({ stableId: 'q1', credit: 1.4, reason: 'half right' })).toBe(
      'credit fraction must be from 0 to 1',
    )
    expect(validateOverride({ stableId: 'q1', credit: 0.5, reason: 'half right' })).toBeNull()
    expect(validateOverride({ stableId: 'q1', credit: 'wrong', reason: 'misread' })).toBeNull()
  })

  it('recomputes the total under the profile rule', () => {
    const rows = gradePaper(
      [
        { stableId: 'q1', key: choice('a'), answer: { type: 'choice', optionId: 'a' } },
        { stableId: 'q2', key: choice('b'), answer: { type: 'choice', optionId: 'c' } },
      ],
      rule,
    )
    const before = applyOverrides(rows, [], rule)
    const after = applyOverrides(
      rows,
      [{ stableId: 'q2', credit: 'correct', reason: 'the key was wrong' }],
      rule,
    )
    expect(before.score.final).toBe(1)
    expect(after.score.final).toBe(2)
    expect(after.outcomes[1]!.fullyCorrect).toBe(true)
  })

  it('honours a fractional credit and marks the question overridden', () => {
    const rows = gradePaper(
      [
        {
          stableId: 'q1',
          key: { type: 'typed', accepted: ['Cairo'] },
          answer: { type: 'typed', text: 'Giza' },
        },
      ],
      perPart,
    )
    const after = applyOverrides(
      rows,
      [{ stableId: 'q1', credit: 0.5, reason: 'close answer' }],
      perPart,
    )
    const results = toQuestionResults(
      after.outcomes.map((outcome, index) => ({ stableId: rows[index]!.stableId, outcome })),
      [{ stableId: 'q1', credit: 0.5, reason: 'close answer' }],
    )
    expect(after.score.final).toBe(0.5)
    expect(results[0]).toMatchObject({ overridden: true, overrideCredit: 0.5 })
  })

  it('refuses an override with no reason instead of storing a blank note', () => {
    const rows = gradePaper(
      [{ stableId: 'q1', key: choice('a'), answer: { type: 'choice', optionId: 'a' } }],
      rule,
    )
    expect(() =>
      applyOverrides(rows, [{ stableId: 'q1', credit: 'wrong', reason: '  ' }], rule),
    ).toThrow('override for q1: reason is required')
  })
})

describe('regrade after an answer key fix (ARE-053)', () => {
  const items = [
    {
      stableId: 'q1',
      answer: { type: 'choice' as const, optionId: 'a' },
      oldKey: choice('b'),
      newKey: choice('a'),
    },
    {
      stableId: 'q2',
      answer: { type: 'choice' as const, optionId: 'b' },
      oldKey: choice('b'),
      newKey: choice('b'),
    },
    { stableId: 'q3', answer: null, oldKey: choice('c'), newKey: choice('c') },
  ]

  it('lists only the questions whose verdict changed', () => {
    const plan = planRegrade(items, rule)
    expect(plan.changedQuestions).toEqual(['q1'])
    expect(plan.changed).toBe(true)
    expect(plan.before.final).toBe(1)
    expect(plan.after.final).toBe(2)
  })

  it('reports no change when the key is the same', () => {
    const unchanged = items.map((item) => ({ ...item, newKey: item.oldKey }))
    const plan = planRegrade(unchanged, rule)
    expect(plan.changedQuestions).toEqual([])
    expect(plan.changed).toBe(false)
    expect(plan.before).toEqual(plan.after)
  })

  it('writes the learner note with both scores', () => {
    const plan = planRegrade(items, rule)
    expect(regradeNote(plan.before, plan.after)).toBe(
      'Score updated after an answer key correction: 1 to 2.',
    )
  })
})

describe('result versions (ARE-053 rules 2 and 3)', () => {
  it('numbers versions from one and keeps history readable', () => {
    const versions = [
      { version: 1, reason: 'initial' as const, score: { gross: 1, deductions: 0, final: 1 } },
      {
        version: 2,
        reason: 'answer_key_corrected' as const,
        score: { gross: 2, deductions: 0, final: 2 },
      },
    ]
    expect(nextResultVersion([])).toBe(1)
    expect(nextResultVersion(versions)).toBe(3)
    expect(latestResultVersion(versions)!.version).toBe(2)
    expect(latestResultVersion([])).toBeNull()
  })
})
