/**
 * Which halves of `/courses/assignments` a caller gets. The page renders what this returns, so the
 * owner of a single-user install gets the composer in their own course instead of only the desk.
 */
import { describe, expect, it } from 'vitest'
import { assignmentsView } from '../src/lib/assignment-desks'

const published = { assignments: [{ id: 2 }] }
const empty = { assignments: [] }

describe('assignmentsView', () => {
  it('gives a learner their work', () => {
    expect(assignmentsView('learner', [published])).toBe('work')
    expect(assignmentsView('learner', [])).toBe('work')
  })

  it('gives the staff desk alone when there is no work of their own', () => {
    expect(assignmentsView('publisher', [])).toBe('staff')
    expect(assignmentsView('publisher', [empty])).toBe('staff')
  })

  it('gives staff who are enrolled in the course their work as well as the desk', () => {
    expect(assignmentsView('publisher', [published])).toBe('staff-and-work')
    expect(assignmentsView('publisher', [empty, published])).toBe('staff-and-work')
  })
})
