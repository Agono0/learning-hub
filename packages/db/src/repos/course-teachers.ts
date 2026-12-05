/**
 * The teaching roster of a course (spec LMS-056 roles, LMS-205 a record that survives the teacher
 * leaving). The rules live in `@learning-hub/core/courses`; this file reads and writes
 * `course_teachers` and `course_teacher_audit`.
 *
 * Removing a teacher deletes nothing: the row keeps the name and the day they left, so a mark they
 * gave still names them. When the last teacher leaves, the course is unstaffed: the roster read says
 * so, new enrolments are refused by the enrolment rules, and `course.unstaffed` is emitted once.
 * Adding a teacher back is the ordinary co-teacher path, and it writes an audit row.
 */
import { and, asc, desc, eq, isNull } from 'drizzle-orm'
import { eventBus } from '@learning-hub/core/events'
import {
  canRemoveTeacher,
  teachingLine,
  type TeachingLine,
  type TeachingRole,
  type TeachingRow,
} from '@learning-hub/core/courses'
import { getDb, type LearningHubDB } from '../client'
import { courseTeacherAudit, courseTeachers, courses } from '../schema'

function rowOf(row: typeof courseTeachers.$inferSelect): TeachingRow {
  return {
    id: row.id,
    teacherId: row.teacherId,
    teacherName: row.teacherName,
    role: row.role,
    addedAt: row.addedAt,
    addedBy: row.addedBy,
    removedAt: row.removedAt,
    removedBy: row.removedBy,
    removedReason: row.removedReason,
  }
}

/** Every roster row for a course, current and departed, oldest first. */
export function listTeachingRoster(courseId: number, db: LearningHubDB = getDb()): TeachingRow[] {
  return db
    .select()
    .from(courseTeachers)
    .where(eq(courseTeachers.courseId, courseId))
    .orderBy(asc(courseTeachers.addedAt), asc(courseTeachers.id))
    .all()
    .map(rowOf)
}

/** The teaching line the course page and the catalogue read: who teaches it now, who left. */
export function teachingLineFor(courseId: number, db: LearningHubDB = getDb()): TeachingLine {
  return teachingLine(listTeachingRoster(courseId, db))
}

/** Courses that recorded a teacher and have none left. A course with no rows is not unstaffed. */
export function unstaffedCourseIds(db: LearningHubDB = getDb()): Set<number> {
  const rows = db.select().from(courseTeachers).all()
  const byCourse = new Map<number, TeachingRow[]>()
  for (const row of rows) {
    const list = byCourse.get(row.courseId) ?? []
    list.push(rowOf(row))
    byCourse.set(row.courseId, list)
  }
  const out = new Set<number>()
  for (const [courseId, roster] of byCourse) {
    if (teachingLine(roster).unstaffed) out.add(courseId)
  }
  return out
}

export function courseIsUnstaffed(courseId: number, db: LearningHubDB = getDb()): boolean {
  return teachingLine(listTeachingRoster(courseId, db)).unstaffed
}

/** The actor's own role on the course, or null when they hold no roster row. */
export function teacherRoleOf(
  courseId: number,
  teacherId: string,
  db: LearningHubDB = getDb(),
): TeachingRole | null {
  const row = db
    .select()
    .from(courseTeachers)
    .where(
      and(
        eq(courseTeachers.courseId, courseId),
        eq(courseTeachers.teacherId, teacherId),
        isNull(courseTeachers.removedAt),
      ),
    )
    .all()[0]
  return row?.role ?? null
}

export interface AddTeacherInput {
  courseId: number
  teacherId: string
  teacherName: string
  role: TeachingRole
  /** The verified actor; never a field from the request. */
  actorId: string
}

export type AddTeacherOutcome =
  | { ok: true; id: number; restaffed: boolean }
  | { ok: false; code: 'unknown_course' | 'already_teaching' }

/**
 * Adds a teacher. A teacher already on the course is refused rather than duplicated, and adding the
 * first teacher back to an unstaffed course restores it and emits `course.staffed`.
 */
export function addCourseTeacher(
  input: AddTeacherInput,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): AddTeacherOutcome {
  const course = db
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.id, input.courseId))
    .all()[0]
  if (!course) return { ok: false, code: 'unknown_course' }
  const already = teacherRoleOf(input.courseId, input.teacherId, db)
  if (already !== null) return { ok: false, code: 'already_teaching' }
  const before = courseIsUnstaffed(input.courseId, db)
  const inserted = db
    .insert(courseTeachers)
    .values({
      courseId: input.courseId,
      teacherId: input.teacherId,
      teacherName: input.teacherName,
      role: input.role,
      addedAt: now,
      addedBy: input.actorId,
    })
    .returning({ id: courseTeachers.id })
    .all()[0]!
  db.insert(courseTeacherAudit)
    .values({
      courseId: input.courseId,
      teacherId: input.teacherId,
      action: 'added',
      role: input.role,
      at: now,
      actorId: input.actorId,
      reason: null,
    })
    .run()
  const after = courseIsUnstaffed(input.courseId, db)
  const restaffed = before && !after
  // Emitted after the rows are committed, so a listener always observes durable state.
  if (restaffed) eventBus.emit('course.staffed', { courseId: input.courseId })
  return { ok: true, id: inserted.id, restaffed }
}

export interface RemoveTeacherInput {
  courseId: number
  teacherId: string
  /** The verified actor and the role they hold on this course. */
  actorId: string
  actorRole: TeachingRole
  reason?: string | null
}

export type RemoveTeacherOutcome =
  | { ok: true; unstaffed: boolean }
  | { ok: false; code: 'unknown_course' | 'not_teaching' | 'cannot_remove_owner' }

/**
 * A teacher leaves. Nothing is deleted: the row records who left, when and why, an audit row is
 * written, and when the last teacher leaves the course becomes unstaffed and `course.unstaffed` is
 * emitted once.
 */
export function removeCourseTeacher(
  input: RemoveTeacherInput,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): RemoveTeacherOutcome {
  const course = db
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.id, input.courseId))
    .all()[0]
  if (!course) return { ok: false, code: 'unknown_course' }
  const current = db
    .select()
    .from(courseTeachers)
    .where(
      and(
        eq(courseTeachers.courseId, input.courseId),
        eq(courseTeachers.teacherId, input.teacherId),
        isNull(courseTeachers.removedAt),
      ),
    )
    .all()[0]
  if (!current) return { ok: false, code: 'not_teaching' }
  const refusal = canRemoveTeacher(input.actorRole, current.role)
  if (!refusal.ok) return { ok: false, code: refusal.code }
  db.update(courseTeachers)
    .set({ removedAt: now, removedBy: input.actorId, removedReason: input.reason ?? null })
    .where(eq(courseTeachers.id, current.id))
    .run()
  db.insert(courseTeacherAudit)
    .values({
      courseId: input.courseId,
      teacherId: input.teacherId,
      action: 'removed',
      role: current.role,
      at: now,
      actorId: input.actorId,
      reason: input.reason ?? null,
    })
    .run()
  const unstaffed = courseIsUnstaffed(input.courseId, db)
  if (unstaffed) eventBus.emit('course.unstaffed', { courseId: input.courseId })
  return { ok: true, unstaffed }
}

export interface TeachingAuditRow {
  id: number
  teacherId: string
  action: 'added' | 'removed'
  role: TeachingRole
  at: number
  actorId: string
  reason: string | null
}

/** The adds and removals on one course, newest first: the record of a teacher's return. */
export function teachingAudit(courseId: number, db: LearningHubDB = getDb()): TeachingAuditRow[] {
  return db
    .select()
    .from(courseTeacherAudit)
    .where(eq(courseTeacherAudit.courseId, courseId))
    .orderBy(desc(courseTeacherAudit.at), desc(courseTeacherAudit.id))
    .all()
    .map((row) => ({
      id: row.id,
      teacherId: row.teacherId,
      action: row.action,
      role: row.role,
      at: row.at,
      actorId: row.actorId,
      reason: row.reason,
    }))
}
