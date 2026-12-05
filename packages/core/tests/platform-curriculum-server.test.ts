import { describe, expect, it } from 'vitest'
import {
  COURSE_HIERARCHY,
  GENERATION_ROUTES,
  generatesContent,
  inserterCount,
  masteryRowsWithCourse,
  partialCourseVisible,
} from '../src/platform-curriculum-server'

describe('generated course persistence (PLAT-982)', () => {
  it('serves both generation routes from one inserter (rule 1, acceptance 1)', () => {
    expect(GENERATION_ROUTES).toHaveLength(2)
    expect(inserterCount()).toBe(1)
  })

  it('writes the whole hierarchy in one transaction (rule 2, acceptance 2)', () => {
    expect(COURSE_HIERARCHY).toEqual([
      'track',
      'course',
      'units',
      'lessons',
      'skills',
      'skill-edges',
    ])
    expect(partialCourseVisible()).toBe(false)
  })

  it('initialises mastery with the course and generates nothing itself (rules 4-5)', () => {
    expect(masteryRowsWithCourse()).toBe(true)
    expect(generatesContent()).toBe(false)
  })
})
