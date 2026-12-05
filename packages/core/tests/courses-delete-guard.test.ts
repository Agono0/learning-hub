/** A guarded delete, and the operations the app does not offer (LMS-183). */
import { describe, expect, it } from 'vitest'
import { NO_COURSE_OPERATIONS, deleteGuard, noOperationsArePaired } from '../src/courses/lifecycle'

describe('the guarded delete', () => {
  it('refuses with every reason named', () => {
    const decision = deleteGuard({ certificates: 1, submissions: 4, examAttempts: 2, learners: 9 })
    expect(decision.ok).toBe(false)
    if (decision.ok) return
    expect(decision.code).toBe('course_has_records')
    expect(decision.reasons).toEqual(['certificates', 'submissions', 'exam_attempts', 'learners'])
  })

  it('deletes an empty course with a count of what goes', () => {
    const decision = deleteGuard({ certificates: 0, submissions: 0, examAttempts: 0, learners: 0 })
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    expect(decision.line).toContain('Enrolments: 0')
    const withLearners = deleteGuard({
      certificates: 0,
      submissions: 0,
      examAttempts: 0,
      learners: 3,
    })
    expect(withLearners.ok).toBe(false)
    if (withLearners.ok) return
    expect(withLearners.reasons).toEqual(['learners'])
  })
})

describe('the operations the app does not offer', () => {
  it('states five limits, each with what happens instead', () => {
    expect(NO_COURSE_OPERATIONS).toHaveLength(5)
    expect(noOperationsArePaired()).toBe(true)
  })
})
