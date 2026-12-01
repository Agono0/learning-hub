import { describe, expect, it } from 'vitest'
import {
  type ExamAnswerValue,
  type ExamKey,
  type ScoringRule,
  gradeFillBlank,
  gradeMatching,
  gradeMultiChoice,
  gradeNumeric,
  gradeOrdering,
  gradeQuestion,
  gradeSection,
  gradeTrueFalse,
  gradeTyped,
  parseExamNumber,
} from '../src/exam-sim/index'

const allOrNothing: ScoringRule = {
  pointsPerQuestion: 1,
  negativeFraction: 0,
  partialCredit: 'none',
}
const perPart: ScoringRule = { ...allOrNothing, partialCredit: 'per_part' }
const negative: ScoringRule = {
  pointsPerQuestion: 1,
  negativeFraction: 0.25,
  partialCredit: 'none',
}

describe('multiple choice grading (ARE-044)', () => {
  it('grades a single answer by option id, not position', () => {
    const key: ExamKey = { type: 'choice', optionId: 'b' }
    const right = gradeQuestion(key, { type: 'choice', optionId: 'b' }, allOrNothing)
    const wrong = gradeQuestion(key, { type: 'choice', optionId: 'a' }, allOrNothing)
    expect(right).toMatchObject({
      answered: true,
      correctParts: 1,
      totalParts: 1,
      fullyCorrect: true,
    })
    expect(wrong).toMatchObject({ answered: true, correctParts: 0, fullyCorrect: false })
  })

  it('treats an untouched question as unanswered, not wrong', () => {
    const key: ExamKey = { type: 'choice', optionId: 'b' }
    expect(gradeQuestion(key, { type: 'choice', optionId: null }, negative)).toMatchObject({
      answered: false,
      correctParts: 0,
    })
    expect(gradeQuestion(key, null, negative).answered).toBe(false)
  })

  it('wants the exact set in all-or-nothing mode', () => {
    const key: ExamKey = { type: 'multi-choice', optionIds: ['a', 'c'] }
    const exact = gradeMultiChoice(key, { type: 'multi-choice', optionIds: ['c', 'a'] }, false)
    const short = gradeMultiChoice(key, { type: 'multi-choice', optionIds: ['a'] }, false)
    const extra = gradeMultiChoice(key, { type: 'multi-choice', optionIds: ['a', 'c', 'd'] }, false)
    expect(exact).toMatchObject({ correctParts: 2, totalParts: 2, fullyCorrect: true })
    expect(short).toMatchObject({ correctParts: 0, fullyCorrect: false })
    expect(extra).toMatchObject({ correctParts: 0, fullyCorrect: false })
  })

  it('credits per option and lets a wrong pick cancel a right one', () => {
    const key: ExamKey = { type: 'multi-choice', optionIds: ['a', 'b', 'c'] }
    const twoOfThree = gradeMultiChoice(key, { type: 'multi-choice', optionIds: ['a', 'b'] }, true)
    const cancelled = gradeMultiChoice(key, { type: 'multi-choice', optionIds: ['a', 'z'] }, true)
    const allThree = gradeMultiChoice(
      key,
      { type: 'multi-choice', optionIds: ['a', 'b', 'c'] },
      true,
    )
    expect(twoOfThree).toMatchObject({ correctParts: 2, totalParts: 3, fullyCorrect: false })
    expect(cancelled).toMatchObject({ correctParts: 0, fullyCorrect: false })
    expect(allThree).toMatchObject({ correctParts: 3, fullyCorrect: true })
  })
})

describe('true or false grading (ARE-045)', () => {
  const key: ExamKey = { type: 'true-false', value: true }

  it('grades by exact boolean and mirrors the key', () => {
    expect(gradeTrueFalse(key, { type: 'true-false', value: true })).toMatchObject({
      answered: true,
      correctParts: 1,
      fullyCorrect: true,
    })
    expect(
      gradeTrueFalse({ type: 'true-false', value: false }, { type: 'true-false', value: false })
        .fullyCorrect,
    ).toBe(true)
    expect(gradeTrueFalse(key, { type: 'true-false', value: false }).correctParts).toBe(0)
  })

  it('counts a never-selected answer as unanswered', () => {
    expect(gradeTrueFalse(key, { type: 'true-false', value: null })).toMatchObject({
      answered: false,
      correctParts: 0,
    })
  })
})

describe('typed answer grading (ARE-046)', () => {
  const key = { accepted: ['القاهرة', 'مصر'] }

  it('passes on any accepted answer and names the policy used', () => {
    const match = gradeTyped(key, 'مصر', 'ignore-diacritics')
    expect(match).toMatchObject({
      answered: true,
      correctParts: 1,
      policyApplied: 'ignore-diacritics',
    })
    expect(gradeTyped(key, 'الإسكندرية', 'ignore-diacritics').correctParts).toBe(0)
  })

  it('folds diacritics only under a policy that allows it', () => {
    const vowelled = { accepted: ['مَدْرَسَة'] }
    expect(gradeTyped(vowelled, 'مدرسة', 'ignore-diacritics').correctParts).toBe(1)
    expect(gradeTyped(vowelled, 'مدرسة', 'strict').correctParts).toBe(0)
  })

  it('forces strict on a task about the marks, whatever the deck says', () => {
    const marks = { accepted: ['كَتَبَ'], task: 'vocalization' as const }
    expect(gradeTyped(marks, 'كتب', 'ignore-diacritics-and-hamza')).toMatchObject({
      correctParts: 0,
      policyApplied: 'strict',
    })
  })

  it('honours a per-question override', () => {
    const strictQuestion = { accepted: ['مَدْرَسَة'], override: 'strict' as const }
    expect(gradeTyped(strictQuestion, 'مدرسة', 'ignore-diacritics')).toMatchObject({
      correctParts: 0,
      policyApplied: 'strict',
    })
  })

  it('case folds Latin text and leaves Arabic alone', () => {
    expect(gradeTyped({ accepted: ['Cairo'] }, '  cairo ', 'ignore-diacritics').correctParts).toBe(
      1,
    )
    expect(gradeTyped({ accepted: ['CAIRO'] }, 'Cairo', 'strict').correctParts).toBe(1)
  })

  it('strips learner tatweel and folds digits in either family', () => {
    expect(gradeTyped({ accepted: ['كتاب'] }, 'كتـاب', 'strict').correctParts).toBe(1)
    expect(gradeTyped({ accepted: ['2026'] }, '٢٠٢٦', 'strict').correctParts).toBe(1)
  })

  it('treats an empty typed answer as unanswered', () => {
    expect(gradeTyped(key, '   ', 'ignore-diacritics')).toMatchObject({
      answered: false,
      correctParts: 0,
    })
  })
})

describe('matching grading (ARE-047)', () => {
  const key: ExamKey = {
    type: 'matching',
    pairs: { s1: 't1', s2: 't2', s3: 't3' },
  }

  it('grades by pair id so a shuffled column still grades right', () => {
    const graded = gradeMatching(
      key,
      { type: 'matching', pairs: { s1: 't1', s2: 't2', s3: 't3' } },
      false,
    )
    expect(graded).toMatchObject({ answered: true, correctParts: 3, fullyCorrect: true })
  })

  it('counts an unpaired source as wrong, never as unanswered', () => {
    const partial = { type: 'matching' as const, pairs: { s1: 't1', s2: 't2', s3: null } }
    const strictMode = gradeMatching(key, partial, false)
    const perPartMode = gradeMatching(key, partial, true)
    expect(strictMode).toMatchObject({ answered: true, correctParts: 0, fullyCorrect: false })
    expect(perPartMode).toMatchObject({ answered: true, correctParts: 2, totalParts: 3 })
  })

  it('is unanswered only when no pair was made at all', () => {
    const empty = gradeMatching(
      key,
      { type: 'matching', pairs: { s1: null, s2: null, s3: null } },
      true,
    )
    expect(empty.answered).toBe(false)
  })
})

describe('ordering grading (ARE-048)', () => {
  const key: ExamKey = { type: 'ordering', order: ['a', 'b', 'c'] }

  it('wants the exact sequence all-or-nothing', () => {
    expect(gradeOrdering(key, { type: 'ordering', order: ['a', 'b', 'c'] }, false)).toMatchObject({
      correctParts: 3,
      fullyCorrect: true,
    })
    expect(gradeOrdering(key, { type: 'ordering', order: ['b', 'a', 'c'] }, false)).toMatchObject({
      correctParts: 0,
      fullyCorrect: false,
    })
  })

  it('counts items in their absolute position per part', () => {
    const graded = gradeOrdering(key, { type: 'ordering', order: ['b', 'a', 'c'] }, true)
    expect(graded).toMatchObject({ answered: true, correctParts: 1, totalParts: 3 })
    const short = gradeOrdering(key, { type: 'ordering', order: ['a'] }, true)
    expect(short).toMatchObject({ correctParts: 1, totalParts: 3, fullyCorrect: false })
  })

  it('treats an empty order as unanswered', () => {
    expect(gradeOrdering(key, { type: 'ordering', order: [] }, true).answered).toBe(false)
  })
})

describe('fill the blank grading (ARE-049)', () => {
  const key: ExamKey = {
    type: 'fill-blank',
    blanks: [
      { id: 'b1', accepted: ['القاهرة'] },
      { id: 'b2', accepted: ['النيل'] },
    ],
  }

  it('grades each blank as its own typed answer', () => {
    const both = gradeFillBlank(
      key,
      { type: 'fill-blank', blanks: { b1: 'القاهرة', b2: 'النيل' } },
      false,
      'ignore-diacritics',
    )
    expect(both).toMatchObject({ correctParts: 2, totalParts: 2, fullyCorrect: true })
  })

  it('credits one right blank per part and none all-or-nothing', () => {
    const one = { type: 'fill-blank' as const, blanks: { b1: 'القاهرة', b2: 'دجلة' } }
    expect(gradeFillBlank(key, one, true, 'ignore-diacritics').correctParts).toBe(1)
    expect(gradeFillBlank(key, one, false, 'ignore-diacritics').correctParts).toBe(0)
  })

  it('is answered once any blank carries text', () => {
    const oneBlank = gradeFillBlank(
      key,
      { type: 'fill-blank', blanks: { b1: 'القاهرة' } },
      true,
      'strict',
    )
    expect(oneBlank).toMatchObject({ answered: true, correctParts: 1, totalParts: 2 })
    const none = gradeFillBlank(key, { type: 'fill-blank', blanks: {} }, true, 'strict')
    expect(none.answered).toBe(false)
  })
})

describe('numeric grading (ARE-050)', () => {
  const key: ExamKey = { type: 'numeric', value: 12, tolerance: 0.5 }

  it('parses both digit families and both decimal separators', () => {
    expect(parseExamNumber('١٢')).toEqual({ value: 12, unit: '' })
    expect(parseExamNumber('12٫5')).toEqual({ value: 12.5, unit: '' })
    expect(parseExamNumber('1,234')).toEqual({ value: 1234, unit: '' })
    expect(parseExamNumber('12 cm')).toEqual({ value: 12, unit: 'cm' })
    expect(parseExamNumber('  -3.5 ')).toEqual({ value: -3.5, unit: '' })
    expect(parseExamNumber('abc')).toBeNull()
    expect(parseExamNumber('   ')).toBeNull()
  })

  it('grades inside the inclusive tolerance', () => {
    expect(gradeNumeric(key, { type: 'numeric', raw: '12' }).correctParts).toBe(1)
    expect(gradeNumeric(key, { type: 'numeric', raw: '١٢٫٥' }).correctParts).toBe(1)
    expect(gradeNumeric(key, { type: 'numeric', raw: '12.51' }).correctParts).toBe(0)
  })

  it('grades a typed number as answered even when it cannot be read', () => {
    expect(gradeNumeric(key, { type: 'numeric', raw: 'twelve' })).toMatchObject({
      answered: true,
      correctParts: 0,
    })
    expect(gradeNumeric(key, { type: 'numeric', raw: ' ' }).answered).toBe(false)
  })

  it('compares the unit through its per-question aliases only', () => {
    const unitKey: ExamKey = {
      type: 'numeric',
      value: 5,
      tolerance: 0,
      unit: 'cm',
      acceptedUnits: ['سم'],
    }
    expect(gradeNumeric(unitKey, { type: 'numeric', raw: '5 سم' }).correctParts).toBe(1)
    expect(gradeNumeric(unitKey, { type: 'numeric', raw: '5 CM' }).correctParts).toBe(1)
    expect(gradeNumeric(unitKey, { type: 'numeric', raw: '5' }).correctParts).toBe(0)
    expect(gradeNumeric(unitKey, { type: 'numeric', raw: '5 m' }).correctParts).toBe(0)
  })
})

describe('grading a section (ARE-040, ARE-042)', () => {
  it('never subtracts for an untouched question and does for a wrong one', () => {
    const items: Array<{ key: ExamKey; answer?: ExamAnswerValue | null }> = [
      { key: { type: 'choice', optionId: 'a' }, answer: { type: 'choice', optionId: 'a' } },
      { key: { type: 'choice', optionId: 'b' }, answer: { type: 'choice', optionId: 'c' } },
      { key: { type: 'choice', optionId: 'd' }, answer: { type: 'choice', optionId: null } },
    ]
    const graded = gradeSection(items, negative)
    expect(graded.score).toEqual({ gross: 1, deductions: 0.25, final: 0.75 })
    expect(graded.outcomes.map((outcome) => outcome.answered)).toEqual([true, true, false])
  })

  it('scores per-part credit without a deduction for a partly right answer', () => {
    const graded = gradeSection(
      [
        {
          key: { type: 'multi-choice', optionIds: ['a', 'b', 'c'] },
          answer: { type: 'multi-choice', optionIds: ['a', 'b'] },
        },
      ],
      perPart,
    )
    expect(graded.outcomes[0]).toMatchObject({ correctParts: 2, totalParts: 3 })
    expect(graded.score).toEqual({ gross: 0.667, deductions: 0, final: 0.667 })
  })

  it('reports a key and answer that disagree on type instead of throwing', () => {
    const graded = gradeQuestion(
      { type: 'ordering', order: ['a', 'b'] },
      { type: 'typed', text: 'a' },
      allOrNothing,
    )
    expect(graded).toMatchObject({ answered: false, mismatch: 'key is ordering, answer is typed' })
  })

  it('grades a typed section under one deck policy', () => {
    const graded = gradeSection(
      [
        {
          key: { type: 'typed', accepted: ['مَدْرَسَة'] },
          answer: { type: 'typed', text: 'مدرسة' },
        },
        {
          key: { type: 'dictation', accepted: ['كَتَبَ'] },
          answer: { type: 'dictation', text: 'كتب' },
        },
      ],
      allOrNothing,
      'ignore-diacritics',
    )
    expect(graded.outcomes.map((outcome) => outcome.correctParts)).toEqual([1, 1])
    expect(graded.outcomes.map((outcome) => outcome.policyApplied)).toEqual([
      'ignore-diacritics',
      'ignore-diacritics',
    ])
    expect(graded.score).toEqual({ gross: 2, deductions: 0, final: 2 })
  })
})
