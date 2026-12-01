/**
 * Course prerequisite persistence (spec LMS-208, LMS-209, LMS-200). The rules live in
 * `@learning-hub/core/courses`; this file reads and writes `course_prerequisites`,
 * `course_prerequisite_exceptions` and `course_notices_sent` and applies those rules.
 */
import { and, eq, inArray } from 'drizzle-orm'
import {
  canDeleteCourse,
  conditionChangeImpact,
  validateNewPrerequisite,
  type ConditionChangeImpact,
  type CoursePrerequisite,
  type CourseRecords,
  type DeleteDecision,
  type EnrolledLearner,
  type PrerequisiteCondition,
  type PrerequisiteError,
} from '@learning-hub/core/courses'
import { getDb, type LearningHubDB } from '../index'
import { courseRecords } from './lifecycle'
import { deleteCourse } from './curriculum'
import {
  courseNoticesSent,
  coursePrerequisiteExceptions,
  coursePrerequisites,
  courses,
} from '../schema'

/** All prerequisite edges, as the core rules expect them. */
export function listCoursePrerequisites(database?: LearningHubDB): CoursePrerequisite[] {
  const db = database ?? getDb()
  return db
    .select()
    .from(coursePrerequisites)
    .all()
    .map((r) => ({
      courseId: String(r.courseId),
      requiresCourseId: String(r.requiresCourseId),
      condition: r.condition,
    }))
}

export type AddPrerequisiteResult =
  | { ok: true; id: number }
  | { ok: false; error: PrerequisiteError | { code: 'unknown_course'; courseId: string } }

/** Adds a prerequisite after the core checks: condition, self, duplicate and cycle. */
export function addCoursePrerequisite(
  input: { courseId: number; requiresCourseId: number; condition: string },
  now: number = Date.now(),
  database?: LearningHubDB,
): AddPrerequisiteResult {
  const db = database ?? getDb()
  const known = db
    .select({ id: courses.id })
    .from(courses)
    .where(inArray(courses.id, [input.courseId, input.requiresCourseId]))
    .all()
    .map((r) => r.id)
  for (const id of [input.courseId, input.requiresCourseId]) {
    if (!known.includes(id))
      return { ok: false, error: { code: 'unknown_course', courseId: String(id) } }
  }
  const error = validateNewPrerequisite(listCoursePrerequisites(db), {
    courseId: String(input.courseId),
    requiresCourseId: String(input.requiresCourseId),
    condition: input.condition,
  })
  if (error) return { ok: false, error }
  const row = db
    .insert(coursePrerequisites)
    .values({
      courseId: input.courseId,
      requiresCourseId: input.requiresCourseId,
      condition: input.condition as PrerequisiteCondition,
      createdAt: now,
    })
    .returning({ id: coursePrerequisites.id })
    .all()[0]!
  return { ok: true, id: row.id }
}

export function removeCoursePrerequisite(
  courseId: number,
  requiresCourseId: number,
  database?: LearningHubDB,
): boolean {
  const db = database ?? getDb()
  return (
    db
      .delete(coursePrerequisites)
      .where(
        and(
          eq(coursePrerequisites.courseId, courseId),
          eq(coursePrerequisites.requiresCourseId, requiresCourseId),
        ),
      )
      .run().changes > 0
  )
}

/** The count shown before a condition change is saved. Reads only, writes nothing. */
export function previewConditionChange(
  courseId: number,
  requiresCourseId: number,
  to: PrerequisiteCondition,
  learners: EnrolledLearner[],
  database?: LearningHubDB,
): ConditionChangeImpact | null {
  const db = database ?? getDb()
  const row = db
    .select()
    .from(coursePrerequisites)
    .where(
      and(
        eq(coursePrerequisites.courseId, courseId),
        eq(coursePrerequisites.requiresCourseId, requiresCourseId),
      ),
    )
    .all()[0]
  if (!row) return null
  return conditionChangeImpact(row.condition, to, learners)
}

/**
 * Applies a condition change. Learners who met the old condition and fail the new one get a
 * recorded exception, and each affected learner gets one notice row, never a second.
 */
export function applyConditionChange(
  courseId: number,
  requiresCourseId: number,
  to: PrerequisiteCondition,
  learners: EnrolledLearner[],
  now: number = Date.now(),
  database?: LearningHubDB,
): { impact: ConditionChangeImpact; noticesQueued: string[] } | null {
  const db = database ?? getDb()
  const impact = previewConditionChange(courseId, requiresCourseId, to, learners, db)
  if (!impact) return null
  db.transaction((tx) => {
    for (const userId of impact.keepAsException) {
      tx.insert(coursePrerequisiteExceptions)
        .values({ courseId, userId, grantedAt: now, reason: `condition changed to ${to}` })
        .onConflictDoNothing()
        .run()
    }
    tx.update(coursePrerequisites)
      .set({ condition: to })
      .where(
        and(
          eq(coursePrerequisites.courseId, courseId),
          eq(coursePrerequisites.requiresCourseId, requiresCourseId),
        ),
      )
      .run()
  })
  const noticesQueued: string[] = []
  for (const userId of impact.keepAsException) {
    const r = db
      .insert(courseNoticesSent)
      .values({ courseId, userId, kind: 'prerequisite_changed', sentAt: now })
      .onConflictDoNothing()
      .run()
    if (r.changes > 0) noticesQueued.push(userId)
  }
  return { impact, noticesQueued }
}

export function listPrerequisiteExceptions(courseId: number, database?: LearningHubDB): string[] {
  const db = database ?? getDb()
  return db
    .select({ userId: coursePrerequisiteExceptions.userId })
    .from(coursePrerequisiteExceptions)
    .where(eq(coursePrerequisiteExceptions.courseId, courseId))
    .all()
    .map((r) => r.userId)
    .sort()
}

/**
 * Refuses with the dependent list; deletes the course only when nothing requires it and nothing
 * recorded happened in it (LMS-183). Every delete path goes through this one.
 */
export function deleteCourseGuarded(
  courseId: number,
  database?: LearningHubDB,
): DeleteDecision & { records?: CourseRecords } {
  const db = database ?? getDb()
  const decision = canDeleteCourse(String(courseId), listCoursePrerequisites(db))
  if (!decision.allowed) return decision
  const records = courseRecords(courseId, db)
  const recorded =
    records.certificates + records.submissions + records.examAttempts + records.learners
  if (recorded > 0) return { allowed: false, dependents: [], records }
  deleteCourse(courseId, db)
  return decision
}
