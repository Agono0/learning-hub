import { describe, expect, it } from 'vitest'
import {
  DEFAULT_BANDS,
  bandFor,
  checkScaleChange,
  describeScale,
  validateScale,
  type CourseScale,
} from '../src/grading/scale'
import { checkHalfMarks, releaseMark, roundMark } from '../src/grading/rounding'
import { checkRubric, convertToBand, markRubric, rubricTotal } from '../src/grading/rubric'

const scale: CourseScale = validateScale({
  kind: 'percentage',
  bands: DEFAULT_BANDS,
  rounding: 'half_up',
  halfMarks: false,
}) as never
const okScale = (scale as unknown as { scale: CourseScale }).scale

describe('the course scale', () => {
  it('needs labels in words and refuses ranking language', () => {
    expect(validateScale({ kind: 'percentage', bands: DEFAULT_BANDS })).toMatchObject({ ok: true })
    expect(
      validateScale({ kind: 'percentage', bands: [{ from: 0, to: 100, label: '' }] }),
    ).toMatchObject({ ok: false, code: 'label_required' })
    expect(
      validateScale({ kind: 'percentage', bands: [{ from: 0, to: 100, label: 'Top 10 percent' }] }),
    ).toMatchObject({ ok: false, code: 'ranking_language' })
    expect(
      validateScale({
        kind: 'percentage',
        bands: [
          { from: 0, to: 60, label: 'Not yet' },
          { from: 70, to: 101, label: 'Good' },
        ],
      }),
    ).toMatchObject({ ok: false, code: 'bad_bands' })
    expect(validateScale({ kind: 'four_level', bands: DEFAULT_BANDS })).toMatchObject({ ok: true })
    expect(describeScale(okScale)).toContain('Pass 50 to 70')
  })

  it('holds the scale still once a mark is released, and names the count', () => {
    const next = { ...okScale, rounding: 'half_even' as const }
    expect(checkScaleChange(okScale, next, 0)).toEqual({ ok: true })
    expect(checkScaleChange(okScale, next, 3)).toEqual({
      ok: false,
      code: 'marks_released',
      affected: 3,
    })
    expect(checkScaleChange(okScale, { ...okScale, halfMarks: true }, 3)).toEqual({ ok: true })
  })
})

describe('rounding', () => {
  it('rounds half up or half to even, once, at the band edges', () => {
    expect(roundMark(49.5, 'half_up')).toBe(50)
    expect(roundMark(49.5, 'half_even')).toBe(50)
    expect(roundMark(69.5, 'half_up')).toBe(70)
    expect(roundMark(69.5, 'half_even')).toBe(70)
    expect(roundMark(70.5, 'half_up')).toBe(71)
    expect(roundMark(70.5, 'half_even')).toBe(70)
    expect(bandFor(roundMark(49.5, 'half_up'), okScale)!.label).toBe('Pass')
    expect(bandFor(roundMark(49.4, 'half_up'), okScale)!.label).toBe('Not yet')
    expect(bandFor(roundMark(89.5, 'half_up'), okScale)!.label).toBe('Ready to teach it')
  })

  it('refuses a half mark when the course disallows them', () => {
    expect(checkHalfMarks(12.5, false)).toMatchObject({ ok: false, code: 'half_not_allowed' })
    expect(checkHalfMarks(12.5, true)).toMatchObject({ ok: true })
    const released = releaseMark(12.5, { rounding: 'half_up', halfMarks: true })
    expect(released).toMatchObject({ ok: true, mark: { raw: 12.5, released: 13, rounded: true } })
    expect(releaseMark(12.5, { rounding: 'half_up', halfMarks: false })).toMatchObject({
      ok: false,
    })
    expect(
      releaseMark(9.5, { rounding: 'half_even', halfMarks: true, passMark: 10 }),
    ).toMatchObject({
      ok: true,
      mark: { released: 10, crossedPass: true },
    })
  })
})

describe('the rubric', () => {
  const criteria = [
    {
      id: 'accuracy',
      label: 'Accuracy',
      levels: [
        { id: 'weak', label: 'Weak', points: 4 },
        { id: 'good', label: 'Good', points: 12 },
      ],
    },
    {
      id: 'clarity',
      label: 'Clarity',
      levels: [
        { id: 'fair', label: 'Fair', points: 4 },
        { id: 'strong', label: 'Strong', points: 8 },
      ],
    },
  ]

  it('takes each value from the rubric and adds them up', () => {
    expect(rubricTotal(criteria)).toBe(20)
    expect(checkRubric(criteria, 20)).toEqual({ ok: true, total: 20 })
    expect(checkRubric(criteria, 15)).toMatchObject({ ok: false, code: 'over_total' })
    expect(checkRubric([], 20)).toMatchObject({ ok: false, code: 'empty' })
    const marked = markRubric(criteria, [
      { criterionId: 'accuracy', levelId: 'good' },
      { criterionId: 'clarity', levelId: 'fair' },
    ])
    expect(marked).toMatchObject({ ok: true, mark: { total: 16, missing: [] } })
    expect(markRubric(criteria, [{ criterionId: 'accuracy', levelId: 'good' }])).toMatchObject({
      ok: true,
      mark: { total: 12, missing: ['clarity'] },
    })
  })

  it('states the conversion as two numbers and one sentence', () => {
    const out = convertToBand(18, 20, okScale)!
    expect(out.percent).toBe(90)
    expect(out.band!.label).toBe('Ready to teach it')
    expect(out.sentence).toBe('18 of 20 is 90 percent, which falls in Ready to teach it.')
  })
})
