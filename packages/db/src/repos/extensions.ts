/**
 * Extension persistence (spec LMS-168, and the completion flag in LMS-172). The rules live in
 * `@learning-hub/core/courses`; this file reads and writes `extensions` and the
 * course end date an extension may not pass.
 */
import { and, asc, eq, isNull } from 'drizzle-orm'
import {
  extensionAffectsCompletion,
  isLive,
  learnerDueAt,
  validateExtension,
  withdraw,
  type AssignmentDeadline,
  type Extension,
  type ExtensionError,
  type ExtensionReason,
} from '@learning-hub/core/courses'
import { getDb, type LearningHubDB } from '../client'
import { assignments, courses, enrollments, extensions as extensionsTable } from '../schema'

export type ExtensionFailure = {
  code: ExtensionError['code'] | 'not_found' | 'unknown_assignment'
  detail?: string
}

export interface ExtensionView {
  assignmentId: number
  dueAt: number | null
  courseEndsAt: number | null
  extensions: (Extension & { affectsCompletion: boolean })[]
  learners: { userId: string; dueAt: number | null }[]
}

function toExtension(row: typeof extensionsTable.$inferSelect): Extension {
  return {
    id: String(row.id),
    assignmentId: row.assignmentId,
    userId: row.userId,
    dueAt: row.newDueAt,
    reason: (row.reasonCode ?? 'other') as ExtensionReason,
    note: row.note,
    grantedBy: row.grantedBy,
    grantedAt: row.createdAt,
    withdrawnAt: row.withdrawnAt,
  }
}

export function deadlineOf(
  assignmentId: number,
  db: LearningHubDB = getDb(),
): AssignmentDeadline | null {
  const row = db.select().from(assignments).where(eq(assignments.id, assignmentId)).all()[0]
  if (!row) return null
  const course = db.select().from(courses).where(eq(courses.id, row.courseId)).all()[0]
  return { assignmentId, dueAt: row.dueAt ?? null, courseEndsAt: course?.endsAt ?? null }
}

export function extensionsOf(assignmentId: number, db: LearningHubDB = getDb()): Extension[] {
  return db
    .select()
    .from(extensionsTable)
    .where(eq(extensionsTable.assignmentId, assignmentId))
    .orderBy(asc(extensionsTable.id))
    .all()
    .map(toExtension)
}

/** The learners on the course, so the list shows every due time rather than only the extended ones. */
export function learnersOfCourse(courseId: number, db: LearningHubDB = getDb()): string[] {
  return db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.courseId, courseId), eq(enrollments.state, 'active')))
    .all()
    .map((row) => row.userId)
}

/**
 * The course and the assignment an extension belongs to, or null when there is no such extension.
 *
 * A route that withdraws an extension names only its id, and the teaching roster it has to ask is the
 * course's, so the id has to resolve to a course before any gate can run. A row that does not exist
 * answers null rather than throwing, so the caller turns it into the same 404 the repo would.
 */
export function courseOfExtension(
  extensionId: number,
  database?: LearningHubDB,
): { courseId: number; assignmentId: number } | null {
  const db = database ?? getDb()
  const row = db
    .select({ courseId: assignments.courseId, assignmentId: extensionsTable.assignmentId })
    .from(extensionsTable)
    .innerJoin(assignments, eq(assignments.id, extensionsTable.assignmentId))
    .where(eq(extensionsTable.id, extensionId))
    .all()[0]
  return row ?? null
}

export function extensionView(
  assignmentId: number,
  db: LearningHubDB = getDb(),
): ExtensionView | null {
  const deadline = deadlineOf(assignmentId, db)
  if (!deadline) return null
  const assignment = db.select().from(assignments).where(eq(assignments.id, assignmentId)).all()[0]!
  const extensions = extensionsOf(assignmentId, db)
  const learners = learnersOfCourse(assignment.courseId, db)
  return {
    assignmentId,
    dueAt: deadline.dueAt,
    courseEndsAt: deadline.courseEndsAt,
    extensions: extensions.map((extension) => ({
      ...extension,
      affectsCompletion: extensionAffectsCompletion(deadline, extension),
    })),
    learners: learners.map((userId) => ({
      userId,
      dueAt: learnerDueAt(deadline, extensions, userId),
    })),
  }
}

export function grantExtensionDetailed(
  input: {
    assignmentId: number
    userId: string
    dueAt: number
    reason: string
    note?: string
    grantedBy: string
    now?: number
  },
  db: LearningHubDB = getDb(),
): { ok: true; view: ExtensionView } | ({ ok: false } & ExtensionFailure) {
  const now = input.now ?? Date.now()
  const deadline = deadlineOf(input.assignmentId, db)
  if (!deadline) return { ok: false, code: 'not_found' }
  const error = validateExtension({
    deadline,
    dueAt: input.dueAt,
    reason: input.reason,
    note: input.note,
    now,
  })
  if (error) return { ok: false, ...error }
  const existing = db
    .select()
    .from(extensionsTable)
    .where(
      and(
        eq(extensionsTable.assignmentId, input.assignmentId),
        eq(extensionsTable.userId, input.userId),
        isNull(extensionsTable.withdrawnAt),
      ),
    )
    .all()[0]
  const values = {
    assignmentId: input.assignmentId,
    userId: input.userId,
    newDueAt: input.dueAt,
    reasonCode: input.reason,
    note: input.note ?? '',
    grantedBy: input.grantedBy,
    createdAt: now,
    withdrawnAt: null,
  }
  if (existing) {
    db.update(extensionsTable).set(values).where(eq(extensionsTable.id, existing.id)).run()
  } else {
    db.insert(extensionsTable).values(values).run()
  }
  return { ok: true, view: extensionView(input.assignmentId, db)! }
}

export function withdrawExtension(
  extensionId: number,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true; view: ExtensionView } | ({ ok: false } & ExtensionFailure) {
  const row = db.select().from(extensionsTable).where(eq(extensionsTable.id, extensionId)).all()[0]
  if (!row) return { ok: false, code: 'not_found' }
  if (row.withdrawnAt !== null) return { ok: false, code: 'already_withdrawn' }
  const next = withdraw(toExtension(row), now)
  db.update(extensionsTable)
    .set({ withdrawnAt: next.withdrawnAt })
    .where(eq(extensionsTable.id, extensionId))
    .run()
  return { ok: true, view: extensionView(row.assignmentId, db)! }
}

/** True when a learner has a live extension, which is what a reminder recomputes from. */
export function hasLiveExtension(
  assignmentId: number,
  userId: string,
  db: LearningHubDB = getDb(),
): boolean {
  return extensionsOf(assignmentId, db).some(
    (extension) => extension.userId === userId && isLive(extension),
  )
}
