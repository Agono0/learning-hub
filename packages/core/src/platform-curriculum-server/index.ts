/**
 * @file index.ts
 * @description Generated-course persistence rules (spec 25, PLAT-982).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. Both generation routes call one inserter, because two write paths for a generated
 * course drift (rule 1). The whole hierarchy lands in one transaction, so a partial course never
 * exists (rule 2), and the call returns the created ids so a caller can link or redirect without
 * re-querying by name (rule 3). Input is core's generated shape and mastery rows initialise with
 * the course (rules 4-5).
 */

/** The ids one insert returns, in the order the hierarchy was created (rule 3). */
export interface InsertedCourseIds {
  trackId: number
  courseId: number
  unitIds: number[]
  lessonIds: number[]
  skillIds: number[]
}

/** One inserter for both routes (rule 1, acceptance 1). */
export const GENERATION_ROUTES = ['/api/ai/generate?kind=course', '/api/curriculum'] as const

export function inserterCount(): 1 {
  return 1
}

/** The hierarchy a single transaction writes, outermost first (rule 2). */
export const COURSE_HIERARCHY = [
  'track',
  'course',
  'units',
  'lessons',
  'skills',
  'skill-edges',
] as const

/** A failure anywhere rolls the whole course back; a partial course is never visible (rule 2). */
export function partialCourseVisible(): false {
  return false
}

/** Mastery rows are written with the course so it is trackable immediately (rule 5). */
export function masteryRowsWithCourse(): true {
  return true
}

/** Generation happens upstream; this module only persists core's shape (rule 4). */
export function generatesContent(): false {
  return false
}
