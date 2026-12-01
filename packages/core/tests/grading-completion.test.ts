import { describe, expect, it } from 'vitest'
import { DEFAULT_BANDS, validateScale, type CourseScale } from '../src/grading/scale'
import {
  checkThreshold,
  completionCheck,
  correctionRoute,
  markBasedCompletion,
  passState,
  thresholdOptions,
} from '../src/grading/completion'

const checked = validateScale({ kind: 'percentage', bands: DEFAULT_BANDS, rounding: 'half_up' })
const scale = (checked as unknown as { scale: CourseScale }).scale

describe('the threshold', () => {
  it('is a band boundary from the scale, or nothing at all', () => {
    expect(thresholdOptions(scale)).toEqual([0, 50, 70, 90])
    expect(checkThreshold(70, scale)).toEqual({ ok: true, threshold: 70 })
    expect(checkThreshold(65, scale)).toEqual({
      ok: false,
      code: 'not_a_boundary',
      allowed: [0, 50, 70, 90],
    })
    expect(checkThreshold(null, scale)).toEqual({ ok: true, threshold: null })
    expect(markBasedCompletion(null)).toBe(false)
    expect(passState(80, null)).toBeNull()
    expect(passState(60, 70)).toBe('not_yet')
    expect(passState(90, 70)).toBe('passed')
  })
})

describe('completion from a mark', () => {
  it('feeds the audit and writes no certificate', () => {
    const passed = completionCheck({ total: 18, maximum: 20, threshold: 70, scale })
    expect(passed).toMatchObject({ passed: true, feeds: 'completion_audit', certificate: 'none' })
    expect(passed.sentence).toContain('No certificate is issued by the mark.')
    expect(completionCheck({ total: 10, maximum: 20, threshold: 70, scale })).toMatchObject({
      passed: false,
      feeds: 'completion_audit',
    })
    expect(completionCheck({ total: 18, maximum: 20, threshold: null, scale })).toMatchObject({
      passed: false,
      feeds: null,
      sentence: 'No threshold is set, so this mark does not decide completion.',
    })
  })

  it('routes a correction that drops below the threshold to the audit, and revokes nothing', () => {
    expect(correctionRoute({ previous: 90, next: 60, threshold: 70 })).toBe('completion_audit')
    expect(correctionRoute({ previous: 90, next: 90, threshold: 70 })).toBe('none')
    expect(correctionRoute({ previous: 40, next: 20, threshold: 70 })).toBe('none')
    expect(correctionRoute({ previous: 90, next: 60, threshold: null })).toBe('none')
  })
})
