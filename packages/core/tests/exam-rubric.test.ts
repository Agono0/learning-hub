/**
 * Oral rubric grading (spec 24/15 ARE-177, 24/68 ARE-516 to ARE-518).
 *
 * What these hold: the weighted arithmetic and the maximum a rubric can give, an
 * unmarked criterion staying missing instead of scoring zero, the rubric snapshot
 * that stops an edit from regrading, the verdict against the exam's own pass
 * fraction, and the calibration spread that reports disagreement without ranking
 * anyone.
 */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_ORAL_RUBRIC,
  calibrationSpread,
  checkOralRubric,
  isMarkComplete,
  markOralRubric,
  normalisedWeights,
  oralVerdict,
  rubricMaximum,
  snapshotRubric,
  type ExamProfileConfig,
  type OralRubric,
} from '../src/exam-profiles'

const rubric: OralRubric = {
  id: 'speaking',
  titleEn: 'Speaking',
  titleAr: 'التحدث',
  criteria: [
    {
      id: 'accuracy',
      labelEn: 'Accuracy',
      labelAr: 'الدقة',
      weight: 2,
      levels: [
        { id: 'full', labelEn: 'Full', labelAr: 'كامل', fraction: 1 },
        { id: 'half', labelEn: 'Half', labelAr: 'نصف', fraction: 0.5 },
        { id: 'none', labelEn: 'None', labelAr: 'لا شيء', fraction: 0 },
      ],
    },
    {
      id: 'clarity',
      labelEn: 'Clarity',
      labelAr: 'الوضوح',
      weight: 1,
      levels: [
        { id: 'full', labelEn: 'Full', labelAr: 'كامل', fraction: 1 },
        { id: 'half', labelEn: 'Half', labelAr: 'نصف', fraction: 0.5 },
      ],
    },
  ],
}

const scoring = (passFraction: number | null): ExamProfileConfig => ({
  timing: { totalMinutes: 30, allowPause: false, randomSectionOrder: false },
  scoring: {
    pointsPerQuestion: 1,
    negativeFraction: 0,
    partialCredit: 'none',
    sectionWeights: null,
    passFraction,
    bands: [],
  },
  sections: [],
})

describe('the rubric itself (ARE-177 rule 1)', () => {
  it('normalizes weights, so any positive numbers are a rubric', () => {
    expect(normalisedWeights(rubric)).toEqual([
      { criterionId: 'accuracy', weight: 2 / 3 },
      { criterionId: 'clarity', weight: 1 / 3 },
    ])
  })

  it('computes the maximum from the best level of each criterion', () => {
    expect(rubricMaximum(rubric)).toBeCloseTo(1, 10)
    const capped: OralRubric = {
      ...rubric,
      criteria: [
        {
          ...rubric.criteria[0]!,
          levels: [{ id: 'top', labelEn: 'Top', labelAr: 'الأعلى', fraction: 0.8 }],
        },
      ],
    }
    expect(rubricMaximum(capped)).toBeCloseTo(0.8, 10)
  })

  it('names every way a rubric can be unusable', () => {
    expect(checkOralRubric({ ...rubric, criteria: [] })).toMatchObject({ code: 'empty' })
    expect(
      checkOralRubric({
        ...rubric,
        criteria: [rubric.criteria[0]!, rubric.criteria[0]!],
      }),
    ).toMatchObject({ code: 'duplicate' })
    expect(
      checkOralRubric({
        ...rubric,
        criteria: [{ ...rubric.criteria[0]!, levels: [] }],
      }),
    ).toMatchObject({ code: 'no_levels' })
    expect(
      checkOralRubric({
        ...rubric,
        criteria: [{ ...rubric.criteria[0]!, weight: -1 }],
      }),
    ).toMatchObject({ code: 'weight_invalid' })
    expect(
      checkOralRubric({
        ...rubric,
        criteria: [
          {
            ...rubric.criteria[0]!,
            levels: [{ id: 'x', labelEn: 'X', labelAr: 'س', fraction: 1.4 }],
          },
        ],
      }),
    ).toMatchObject({ code: 'fraction_invalid' })
    expect(
      checkOralRubric({
        ...rubric,
        criteria: [{ ...rubric.criteria[0]!, weight: 0 }],
      }),
    ).toMatchObject({ code: 'weights_zero' })
    expect(checkOralRubric(rubric).ok).toBe(true)
  })

  it('ships a default rubric a sitting can use from the first day', () => {
    expect(checkOralRubric(DEFAULT_ORAL_RUBRIC).ok).toBe(true)
    expect(DEFAULT_ORAL_RUBRIC.criteria.length).toBeGreaterThanOrEqual(3)
    for (const criterion of DEFAULT_ORAL_RUBRIC.criteria) {
      expect(criterion.labelEn.length).toBeGreaterThan(0)
      expect(criterion.labelAr.length).toBeGreaterThan(0)
      expect(criterion.levels.length).toBeGreaterThanOrEqual(2)
    }
  })
})

describe('marking one answer (ARE-177)', () => {
  it('weights the chosen levels and states the arithmetic', () => {
    const result = markOralRubric(rubric, [
      { criterionId: 'accuracy', levelId: 'full' },
      { criterionId: 'clarity', levelId: 'half', comment: 'rushed at the end' },
    ])
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.mark.total).toBeCloseTo(2 / 3 + 0.5 / 3, 10)
    expect(result.mark.fraction).toBeCloseTo(0.8333, 3)
    expect(result.mark.picks.find((pick) => pick.criterionId === 'clarity')?.comment).toBe(
      'rushed at the end',
    )
    expect(result.mark.arithmetic).toContain('accuracy full')
    expect(isMarkComplete(result.mark)).toBe(true)
  })

  it('leaves an unmarked criterion missing rather than scoring it zero', () => {
    const result = markOralRubric(rubric, [{ criterionId: 'accuracy', levelId: 'full' }])
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.mark.missing).toEqual(['clarity'])
    expect(isMarkComplete(result.mark)).toBe(false)
    // The total is what was actually marked, never a fraction of a guess.
    expect(result.mark.total).toBeCloseTo(2 / 3, 10)
  })

  it('refuses a level that is not in the rubric', () => {
    expect(markOralRubric(rubric, [{ criterionId: 'accuracy', levelId: 'invented' }])).toEqual({
      ok: false,
      code: 'unknown_level',
      detail: 'accuracy/invented',
    })
    expect(markOralRubric(rubric, [{ criterionId: 'nope', levelId: 'full' }])).toEqual({
      ok: false,
      code: 'unknown_criterion',
      detail: 'nope',
    })
  })
})

describe('the mark against the exam’s own model (ARE-177 rule 1)', () => {
  it('reports a percentage and the pass verdict the profile states', () => {
    const marked = markOralRubric(rubric, [
      { criterionId: 'accuracy', levelId: 'full' },
      { criterionId: 'clarity', levelId: 'half' },
    ])
    if (!marked.ok) throw new Error('mark expected')
    expect(oralVerdict(marked.mark, scoring(0.8))).toEqual({ percent: 83.3, passes: true })
    expect(oralVerdict(marked.mark, scoring(0.9))).toEqual({ percent: 83.3, passes: false })
    expect(oralVerdict(marked.mark, scoring(null))).toEqual({ percent: 83.3, passes: null })
  })
})

describe('a snapshot, not a live pointer (ARE-177 rule 4)', () => {
  it('keeps the rubric as it stood when the mark was made', () => {
    const before = snapshotRubric(rubric)
    const edited: OralRubric = {
      ...rubric,
      criteria: [{ ...rubric.criteria[0]!, weight: 99 }],
    }
    const marked = markOralRubric(rubric, [
      { criterionId: 'accuracy', levelId: 'full' },
      { criterionId: 'clarity', levelId: 'full' },
    ])
    if (!marked.ok) throw new Error('mark expected')
    // The stored snapshot still describes the rubric the mark was made against.
    expect(before.criteria[0]!.weight).toBe(2)
    expect(edited.criteria[0]!.weight).toBe(99)
    expect(marked.mark.maximum).toBeCloseTo(1, 10)
    // And a snapshot is a copy: editing it cannot reach back into the original.
    const copy = snapshotRubric(rubric)
    copy.criteria[0]!.levels[0]!.fraction = 0
    expect(rubric.criteria[0]!.levels[0]!.fraction).toBe(1)
  })
})

describe('calibration across graders (ARE-518)', () => {
  it('puts the widest disagreement first and lists every grader', () => {
    const spread = calibrationSpread(rubric, [
      {
        grader: 'a',
        picks: [
          { criterionId: 'accuracy', levelId: 'full' },
          { criterionId: 'clarity', levelId: 'full' },
        ],
      },
      {
        grader: 'b',
        picks: [
          { criterionId: 'accuracy', levelId: 'half' },
          { criterionId: 'clarity', levelId: 'full' },
        ],
      },
    ])
    expect(spread).not.toBeNull()
    expect(spread?.widest).toBe('accuracy')
    expect(spread?.criteria[0]?.criterionId).toBe('accuracy')
    expect(spread?.criteria[0]?.spread).toBeCloseTo(0.5, 10)
    expect(spread?.criteria[1]?.spread).toBe(0)
    expect(spread?.marks.map((mark) => mark.grader)).toEqual(['a', 'b'])
    expect(spread?.spread).toBeCloseTo(1 / 3, 3)
  })

  it('reports nothing to discuss when everyone agreed', () => {
    const same = {
      picks: [
        { criterionId: 'accuracy', levelId: 'full' },
        { criterionId: 'clarity', levelId: 'full' },
      ],
    }
    const spread = calibrationSpread(rubric, [
      { grader: 'a', ...same },
      { grader: 'b', ...same },
    ])
    expect(spread?.spread).toBe(0)
    expect(spread?.widest).toBeNull()
  })

  it('returns null for a round with no marks', () => {
    expect(calibrationSpread(rubric, [])).toBeNull()
  })
})
