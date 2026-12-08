/**
 * #3956: an unstated pass mark stays absent.
 *
 * The schema used to carry `.default(0.8)`, which made "the author chose 80%" and "nobody said
 * anything" the same value in every validated course: the pass-mark screen could not say the course
 * states no mark, clearing an override kept 80%, and a learner who scored 75% was told they failed a
 * threshold the document does not contain. These tests pin the other behaviour: absence survives
 * validation, a stated mark survives with its value (zero included), and the certificate reads a
 * missing mark as completion only.
 */
import { describe, expect, it } from 'vitest'
import { certificateEligibility } from '../src/curriculum/progress'
import { finalExamSchema } from '../src/curriculum/lhcf/schema'

const passScore = finalExamSchema.shape.passScore

describe('the pass score', () => {
  it('stays absent when the author states none', () => {
    expect(passScore.parse(undefined)).toBeUndefined()
  })

  it('keeps a mark the author did state, including zero', () => {
    expect(passScore.parse(0.65)).toBe(0.65)
    expect(passScore.parse(0)).toBe(0)
    expect(passScore.parse(1)).toBe(1)
  })

  it('still refuses a mark outside 0..1', () => {
    expect(passScore.safeParse(1.2).success).toBe(false)
    expect(passScore.safeParse(-0.1).success).toBe(false)
  })
})

describe('the certificate when the course states no mark (3956)', () => {
  const rules = { minLessonCompletion: 1, requireFinalExam: true, requireProjects: false }
  const progress = { completed: 2, total: 2, fraction: 1 }
  const base = { rules, progress, hasFinalExam: true, stagesTotal: 0, stagesCompleted: 0 }

  it('asks for the exam to be taken, never for a threshold nobody chose', () => {
    expect(certificateEligibility({ ...base, bestExamScore: null, examPassScore: null })).toEqual({
      eligible: false,
      missing: ['Take the final exam'],
    })
    expect(certificateEligibility({ ...base, bestExamScore: 0.75, examPassScore: null })).toEqual({
      eligible: true,
      missing: [],
    })
  })

  it('still holds a stated mark', () => {
    expect(certificateEligibility({ ...base, bestExamScore: 0.75, examPassScore: 0.8 })).toEqual({
      eligible: false,
      missing: ['Pass the final exam (80% needed)'],
    })
  })
})
