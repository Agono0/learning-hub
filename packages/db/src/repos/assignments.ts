/**
 * Assignment persistence (spec LMS-090). The rules live in `@learning-hub/core/courses`; this file
 * reads and writes `assignments` and applies the publish guard, the draft rule and the points lock.
 * A learner only ever reads a published assignment, so a draft is invisible even by direct id.
 */
import { and, eq } from 'drizzle-orm'
import {
  assignmentAccess,
  checkEdit,
  judgingBasis,
  publishGuard,
  resubmissionStatement,
  type AssignmentDraft,
  type AssignmentState,
  type PublishError,
  type SubmissionKind,
} from '@learning-hub/core/courses'
import { getDb, type LearningHubDB } from '../client'
import { assignments, courses, submissions } from '../schema'
import { enrolmentOf } from './enrollments'

export interface AssignmentInput {
  courseId: number
  unitId?: number | null
  title: string
  instructions?: string
  dueAt?: number | null
  zone?: string | null
  pointsMax?: number | null
  submissionKind?: SubmissionKind
  rubricId?: string | null
  state?: AssignmentState
}

export type AssignmentFailure = PublishError | { code: 'unknown_course' } | { code: 'not_found' }

function toDraft(row: typeof assignments.$inferSelect): AssignmentDraft {
  return {
    title: row.title,
    instructions: row.instructions,
    dueAt: row.dueAt,
    zone: row.zone,
    pointsMax: row.pointsMax,
    submissionKind: row.submissionKind,
    rubricId: row.rubricId,
    state: row.state,
  }
}

export type CreateOutcome = { ok: true; id: number } | { ok: false; error: AssignmentFailure }

/** Creating an assignment, published at once only when the guard passes. */
export function createAssignment(
  input: AssignmentInput,
  now: number = Date.now(),
  database?: LearningHubDB,
): CreateOutcome {
  const db = database ?? getDb()
  const course = db
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.id, input.courseId))
    .all()[0]
  if (!course) return { ok: false, error: { code: 'unknown_course' } }
  const state = input.state ?? 'draft'
  const draft: AssignmentDraft = {
    title: input.title,
    instructions: input.instructions ?? '',
    dueAt: input.dueAt ?? null,
    zone: input.zone ?? null,
    pointsMax: input.pointsMax ?? null,
    submissionKind: input.submissionKind ?? 'text',
    rubricId: input.rubricId ?? null,
    state,
  }
  if (state === 'published') {
    const error = publishGuard(draft)
    if (error) return { ok: false, error }
  }
  const row = db
    .insert(assignments)
    .values({
      courseId: input.courseId,
      unitId: input.unitId ?? null,
      title: draft.title,
      instructions: draft.instructions,
      dueAt: draft.dueAt,
      zone: draft.zone,
      pointsMax: draft.pointsMax,
      submissionKind: draft.submissionKind as SubmissionKind,
      rubricId: draft.rubricId,
      state,
      createdAt: now,
      updatedAt: now,
      publishedAt: state === 'published' ? now : null,
    })
    .returning({ id: assignments.id })
    .all()[0]!
  return { ok: true, id: row.id }
}

export type UpdateOutcome =
  | { ok: true }
  | { ok: false; error: AssignmentFailure | { code: 'points_locked'; pointsMax: number } }

/**
 * Editing: instructions always, the maximum only while no submission exists. The count is read from
 * `submissions` here, so the lock cannot be talked out of by a caller.
 */
export function updateAssignment(
  id: number,
  patch: Partial<Omit<AssignmentInput, 'courseId'>>,
  now: number = Date.now(),
  database?: LearningHubDB,
): UpdateOutcome {
  const db = database ?? getDb()
  const row = db.select().from(assignments).where(eq(assignments.id, id)).all()[0]
  if (!row) return { ok: false, error: { code: 'not_found' } }
  const submissionCount = db
    .select({ id: submissions.id })
    .from(submissions)
    .where(eq(submissions.assignmentId, id))
    .all().length
  if (patch.pointsMax !== undefined) {
    const decision = checkEdit({ pointsMax: patch.pointsMax ?? undefined }, submissionCount, {
      pointsMax: row.pointsMax ?? 0,
    })
    if (!decision.ok) return { ok: false, error: decision.error }
  }
  const next = { ...toDraft(row), ...patch, title: patch.title ?? row.title }
  const state = patch.state ?? row.state
  if (state === 'published' && row.state !== 'published') {
    const error = publishGuard({ ...next, state })
    if (error) return { ok: false, error }
  }
  db.update(assignments)
    .set({
      title: next.title,
      instructions: patch.instructions ?? row.instructions,
      dueAt: patch.dueAt === undefined ? row.dueAt : patch.dueAt,
      zone: patch.zone === undefined ? row.zone : patch.zone,
      pointsMax: patch.pointsMax === undefined ? row.pointsMax : patch.pointsMax,
      submissionKind: (patch.submissionKind ?? row.submissionKind) as SubmissionKind,
      rubricId: patch.rubricId === undefined ? row.rubricId : patch.rubricId,
      unitId: patch.unitId === undefined ? row.unitId : patch.unitId,
      state,
      updatedAt: now,
      publishedAt: state === 'published' ? (row.publishedAt ?? now) : null,
    })
    .where(eq(assignments.id, id))
    .run()
  return { ok: true }
}

/** Publishing an existing assignment runs the same guard, naming what is missing. */
export function publishAssignment(
  id: number,
  now: number = Date.now(),
  database?: LearningHubDB,
): UpdateOutcome {
  const db = database ?? getDb()
  const row = db.select().from(assignments).where(eq(assignments.id, id)).all()[0]
  if (!row) return { ok: false, error: { code: 'not_found' } }
  const error = publishGuard({ ...toDraft(row), state: 'published' })
  if (error) return { ok: false, error }
  db.update(assignments)
    .set({ state: 'published', publishedAt: row.publishedAt ?? now, updatedAt: now })
    .where(eq(assignments.id, id))
    .run()
  return { ok: true }
}

export interface AssignmentView {
  id: number
  courseId: number
  title: string
  instructions: string
  dueAt: number | null
  zone: string | null
  pointsMax: number | null
  submissionKind: SubmissionKind
  rubricId: string | null
  state: AssignmentState
  /** The one line that says how the work is judged, rubric link included. */
  judgingBasis: string
  /** What the page states about another version, before the learner starts. */
  resubmissionStatement: string
}

function viewOf(row: typeof assignments.$inferSelect): AssignmentView {
  return {
    id: row.id,
    courseId: row.courseId,
    title: row.title,
    instructions: row.instructions,
    dueAt: row.dueAt,
    zone: row.zone,
    pointsMax: row.pointsMax,
    submissionKind: row.submissionKind,
    rubricId: row.rubricId,
    state: row.state,
    judgingBasis: judgingBasis({ pointsMax: row.pointsMax ?? 0, rubricId: row.rubricId }),
    resubmissionStatement: resubmissionStatement(row.resubmissionAllowed, row.resubmissionMax),
  }
}

/** True when this account is an active member of the course that sets the work. */
export function learnerEnrolledIn(
  courseId: number,
  userId: string,
  database?: LearningHubDB,
): boolean {
  return enrolmentOf(courseId, userId, database)?.state === 'active'
}

/**
 * What a learner reads: a published assignment of a course they are enrolled in, or nothing at all.
 * A draft and somebody else's course both answer null, so a direct id discloses neither.
 */
export function getAssignmentForLearner(
  id: number,
  userId: string,
  database?: LearningHubDB,
): AssignmentView | null {
  const db = database ?? getDb()
  const row = db.select().from(assignments).where(eq(assignments.id, id)).all()[0]
  if (!row) return null
  const access = assignmentAccess({
    state: row.state,
    enrolled: learnerEnrolledIn(row.courseId, userId, db),
  })
  return access.open ? viewOf(row) : null
}

/**
 * The learner's own list for one course: published work, and only for a course they are enrolled in.
 * A learner outside the course gets an empty list rather than the course's drafts; the route turns
 * that empty answer into the refusal it states, so the two never look alike.
 */
export function listAssignmentsForLearner(
  courseId: number,
  userId: string,
  database?: LearningHubDB,
): AssignmentView[] {
  const db = database ?? getDb()
  if (!learnerEnrolledIn(courseId, userId, db)) return []
  return db
    .select()
    .from(assignments)
    .where(and(eq(assignments.courseId, courseId), eq(assignments.state, 'published')))
    .all()
    .map(viewOf)
}

/** One assignment as the teacher sees it, drafts included. */
export function getAssignment(id: number, database?: LearningHubDB): AssignmentView | null {
  const db = database ?? getDb()
  const row = db.select().from(assignments).where(eq(assignments.id, id)).all()[0]
  return row ? viewOf(row) : null
}

/** The authoring list: drafts included, because this is the teacher's side. */
export function listAssignments(courseId: number, database?: LearningHubDB): AssignmentView[] {
  const db = database ?? getDb()
  return db.select().from(assignments).where(eq(assignments.courseId, courseId)).all().map(viewOf)
}

export function deleteAssignment(id: number, database?: LearningHubDB): boolean {
  const db = database ?? getDb()
  const row = db
    .delete(assignments)
    .where(and(eq(assignments.id, id)))
    .returning({ id: assignments.id })
    .all()[0]
  return Boolean(row)
}
