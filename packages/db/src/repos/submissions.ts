/**
 * Submission persistence (spec LMS-091, LMS-092). The caps and the receipt rules live in
 * `@learning-hub/core/courses`; this file writes `submissions` with the checksum of what arrived, the
 * time, the late mark and a short reference that carries no ids.
 */
import { createHash, randomInt } from 'node:crypto'
import { and, desc, eq } from 'drizzle-orm'
import {
  applyLatePolicy,
  canResubmit,
  checkSubmission,
  receiptLine,
  type LateOutcome,
  type LatePolicy,
  type SubmissionError,
  type SubmissionFile,
  type SubmissionVersion,
} from '@learning-hub/core/courses'
import { getDb, type LearningHubDB } from '../client'
import { assignments, courses, extensions, submissionReopens, submissions } from '../schema'
import { learnerEnrolledIn } from './assignments'

const REFERENCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export type SubmissionFailure =
  | SubmissionError
  | { code: 'not_found' }
  | { code: 'not_enrolled' }
  | { code: 'unknown_reference' }
  | { code: 'cutoff'; cutoffAt: number }
  | { code: 'not_allowed' }
  | { code: 'limit_reached' }
  | { code: 'grade_closed' }

/** A reference is short, Latin and digits, unique, and encodes neither the user nor the assignment. */
function makeReference(db: LearningHubDB): string {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const pick = () =>
      Array.from(
        { length: 4 },
        () => REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)],
      ).join('')
    const candidate = `${pick()}-${pick()}`
    const taken = db
      .select({ id: submissions.id })
      .from(submissions)
      .where(eq(submissions.reference, candidate))
      .all()[0]
    if (!taken) return candidate
  }
  throw new Error('could not allocate a submission reference')
}

/** The checksum of exactly what was handed in, so a later dispute is settled from the record. */
export function submissionChecksum(input: {
  kind: string
  text?: string | null
  files?: SubmissionFile[]
}): string {
  const canonical = JSON.stringify({
    kind: input.kind,
    text: input.text ?? '',
    files: (input.files ?? []).map((file) => ({ name: file.name, bytes: file.bytes })),
  })
  return createHash('sha256').update(canonical).digest('hex')
}

export interface SubmissionOutcome {
  id: number
  reference: string
  submittedAt: number
  versionNo: number
  late: boolean
  checksum: string
}

/** How many submissions an assignment has, which is what locks the points maximum. */
export function countAssignmentSubmissions(assignmentId: number, database?: LearningHubDB): number {
  const db = database ?? getDb()
  return db
    .select({ id: submissions.id })
    .from(submissions)
    .where(eq(submissions.assignmentId, assignmentId))
    .all().length
}

/** The course's late policy, which every assignment page states before any deadline. */
/**
 * The course and the assignment a submission belongs to, or null when there is no such submission.
 *
 * A route that names a submission still has to know which course's teaching roster to ask, and the
 * request carries only the submission id. A submission that does not exist answers null rather than
 * throwing, so the caller turns it into the same refusal a missing row already gets.
 */
export function courseOfSubmission(
  submissionId: number,
  database?: LearningHubDB,
): { courseId: number; assignmentId: number } | null {
  const db = database ?? getDb()
  const row = db
    .select({ courseId: assignments.courseId, assignmentId: assignments.id })
    .from(submissions)
    .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
    .where(eq(submissions.id, submissionId))
    .all()[0]
  return row ?? null
}

/**
 * The learner a submission belongs to, or null when there is no such submission.
 *
 * `courseOfSubmission` answers which course's roster a route has to ask; this answers whose work it
 * is, which is the question a route asks when the caller is the learner rather than a teacher
 * (#7803). A missing submission answers null for the same reason the sibling read does: the caller
 * turns it into the refusal a missing row already gets.
 */
export function learnerOfSubmission(
  submissionId: number,
  database?: LearningHubDB,
): string | null {
  const db = database ?? getDb()
  const row = db
    .select({ userId: submissions.userId })
    .from(submissions)
    .where(eq(submissions.id, submissionId))
    .all()[0]
  return row?.userId ?? null
}

export function latePolicyOf(courseId: number, database?: LearningHubDB): LatePolicy {
  const db = database ?? getDb()
  const row = db.select().from(courses).where(eq(courses.id, courseId)).all()[0]
  return {
    kind: (row?.latePolicyKind ?? 'none') as LatePolicy['kind'],
    deductionPerDay: row?.lateDeductionPerDay ?? null,
    cutoffAt: row?.lateCutoffAt ?? null,
    rounding: row?.lateRounding ?? 'round',
  }
}

export type LatePolicyOutcome =
  { ok: true } | { ok: false; error: { code: 'unknown_course' } | { code: 'policy_locked' } }

/** The policy belongs to the course and is fixed once the first submission exists. */
export function setLatePolicy(
  courseId: number,
  policy: LatePolicy,
  database?: LearningHubDB,
): LatePolicyOutcome {
  const db = database ?? getDb()
  const course = db
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.id, courseId))
    .all()[0]
  if (!course) return { ok: false, error: { code: 'unknown_course' } }
  const existing = db
    .select({ id: submissions.id })
    .from(submissions)
    .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
    .where(eq(assignments.courseId, courseId))
    .all()
  if (existing.length > 0) return { ok: false, error: { code: 'policy_locked' } }
  db.update(courses)
    .set({
      latePolicyKind: policy.kind,
      lateDeductionPerDay: policy.deductionPerDay ?? null,
      lateCutoffAt: policy.cutoffAt ?? null,
      lateRounding: policy.rounding ?? 'round',
    })
    .where(eq(courses.id, courseId))
    .run()
  return { ok: true }
}

/** The learner's versions for one assignment, oldest first. */
export function versionsOf(
  assignmentId: number,
  userId: string,
  database?: LearningHubDB,
): SubmissionVersion[] {
  const db = database ?? getDb()
  return db
    .select()
    .from(submissions)
    .where(and(eq(submissions.assignmentId, assignmentId), eq(submissions.userId, userId)))
    .all()
    .map((row) => ({
      id: row.id,
      versionNo: row.versionNo,
      submittedAt: row.submittedAt,
      graded: row.graded,
      reference: row.reference,
    }))
}

/** A later due time for one learner, recorded with who granted it. */
export function grantExtension(
  input: { assignmentId: number; userId: string; newDueAt: number; grantedBy: string },
  now: number = Date.now(),
  database?: LearningHubDB,
): { ok: true } | { ok: false; error: { code: 'not_found' } } {
  const db = database ?? getDb()
  const assignment = db
    .select({ id: assignments.id })
    .from(assignments)
    .where(eq(assignments.id, input.assignmentId))
    .all()[0]
  if (!assignment) return { ok: false, error: { code: 'not_found' } }
  const existing = db
    .select({ id: extensions.id })
    .from(extensions)
    .where(
      and(eq(extensions.assignmentId, input.assignmentId), eq(extensions.userId, input.userId)),
    )
    .all()[0]
  const values = {
    newDueAt: input.newDueAt,
    grantedBy: input.grantedBy,
    createdAt: now,
  }
  if (existing) {
    db.update(extensions).set(values).where(eq(extensions.id, existing.id)).run()
  } else {
    db.insert(extensions)
      .values({ assignmentId: input.assignmentId, userId: input.userId, ...values })
      .run()
  }
  return { ok: true }
}

export function extensionFor(
  assignmentId: number,
  userId: string,
  database?: LearningHubDB,
): { newDueAt: number; grantedBy: string; createdAt: number } | null {
  const db = database ?? getDb()
  const row = db
    .select()
    .from(extensions)
    .where(and(eq(extensions.assignmentId, assignmentId), eq(extensions.userId, userId)))
    .all()[0]
  return row ? { newDueAt: row.newDueAt, grantedBy: row.grantedBy, createdAt: row.createdAt } : null
}

/** A reopen after a grade, recorded on the assignment and as its own row (LMS-093 rule 6). */
export function reopenAssignment(
  assignmentId: number,
  reopenedBy: string,
  now: number = Date.now(),
  database?: LearningHubDB,
): { ok: true } | { ok: false; error: { code: 'not_found' } } {
  const db = database ?? getDb()
  const row = db
    .update(assignments)
    .set({ reopenedAt: now })
    .where(eq(assignments.id, assignmentId))
    .returning({ id: assignments.id })
    .all()[0]
  if (!row) return { ok: false, error: { code: 'not_found' } }
  db.insert(submissionReopens).values({ assignmentId, reopenedBy, createdAt: now }).run()
  return { ok: true }
}

/** Grading one version: the teacher states which one, so no grade is attached by guesswork. */
export function markGradedVersion(
  input: { assignmentId: number; submissionId: number },
  now: number = Date.now(),
  database?: LearningHubDB,
): { ok: true; versionNo: number } | { ok: false; error: { code: 'not_found' } } {
  const db = database ?? getDb()
  const row = db.select().from(submissions).where(eq(submissions.id, input.submissionId)).all()[0]
  if (!row || row.assignmentId !== input.assignmentId) {
    return { ok: false, error: { code: 'not_found' } }
  }
  db.update(submissions)
    .set({ graded: false })
    .where(eq(submissions.assignmentId, input.assignmentId))
    .run()
  db.update(submissions).set({ graded: true }).where(eq(submissions.id, input.submissionId)).run()
  db.update(assignments)
    .set({ gradedSubmissionId: input.submissionId, updatedAt: now })
    .where(eq(assignments.id, input.assignmentId))
    .run()
  return { ok: true, versionNo: row.versionNo }
}

/** Handing work in: a new version, accepted after the due time under the course's stated policy. */
export function createSubmission(
  input: {
    assignmentId: number
    userId: string
    kind?: string
    text?: string | null
    files?: SubmissionFile[]
  },
  now: number = Date.now(),
  database?: LearningHubDB,
):
  | {
      ok: true
      submission: SubmissionOutcome
      late: LateOutcome
    }
  | { ok: false; error: SubmissionFailure } {
  const db = database ?? getDb()
  const assignment = db
    .select()
    .from(assignments)
    .where(eq(assignments.id, input.assignmentId))
    .all()[0]
  if (!assignment || assignment.state !== 'published') {
    return { ok: false, error: { code: 'not_found' } }
  }
  // The work belongs to a course, and only its learners hand it in. Without this a published
  // assignment id in a link is enough to file work against somebody else's course.
  if (!learnerEnrolledIn(assignment.courseId, input.userId, db)) {
    return { ok: false, error: { code: 'not_enrolled' } }
  }
  const versions = versionsOf(input.assignmentId, input.userId, db)
  const decision = canResubmit({
    allowed: assignment.resubmissionAllowed,
    max: assignment.resubmissionMax,
    versions,
    graded: versions.some((version) => version.graded),
    reopenedAt: assignment.reopenedAt,
  })
  if (!decision.ok) return { ok: false, error: { code: decision.reason } }
  const draft = {
    kind: input.kind ?? assignment.submissionKind,
    text: input.text ?? '',
    files: input.files ?? [],
  }
  const error = checkSubmission(draft)
  if (error) return { ok: false, error }
  const extension = extensionFor(input.assignmentId, input.userId, db)
  const late = applyLatePolicy({
    policy: latePolicyOf(assignment.courseId, db),
    pointsMax: assignment.pointsMax ?? 0,
    dueAt: assignment.dueAt,
    submittedAt: now,
    extensionDueAt: extension?.newDueAt ?? null,
  })
  if (!late.accepted) return { ok: false, error: { code: 'cutoff', cutoffAt: late.cutoffAt } }
  const checksum = submissionChecksum(draft)
  const reference = makeReference(db)
  const row = db
    .insert(submissions)
    .values({
      assignmentId: input.assignmentId,
      userId: input.userId,
      kind: draft.kind as 'text' | 'file' | 'files' | 'project_stage',
      text: draft.text,
      files: draft.files,
      checksum,
      reference,
      submittedAt: now,
      versionNo: decision.versionNo,
      graded: false,
      late: late.late,
    })
    .returning({ id: submissions.id })
    .all()[0]!
  return {
    ok: true,
    late,
    submission: {
      id: row.id,
      reference,
      submittedAt: now,
      versionNo: decision.versionNo,
      late: late.late,
      checksum,
    },
  }
}

export interface SubmissionView {
  id: number
  assignmentId: number
  assignmentTitle: string
  userId: string
  kind: string
  text: string | null
  files: SubmissionFile[]
  checksum: string
  reference: string
  submittedAt: number
  versionNo: number
  graded: boolean
  late: boolean
  deletedAt: number | null
}

function viewOf(row: typeof submissions.$inferSelect, assignmentTitle: string): SubmissionView {
  return {
    id: row.id,
    assignmentId: row.assignmentId,
    assignmentTitle,
    userId: row.userId,
    kind: row.kind,
    text: row.text,
    files: row.files,
    checksum: row.checksum,
    reference: row.reference,
    submittedAt: row.submittedAt,
    versionNo: row.versionNo,
    graded: row.graded,
    late: row.late,
    deletedAt: row.deletedAt,
  }
}

/** The learner's own latest submission, which they can always read and download. */
export function latestSubmission(
  assignmentId: number,
  userId: string,
  database?: LearningHubDB,
): SubmissionView | null {
  const db = database ?? getDb()
  const rows = db
    .select({ submission: submissions, title: assignments.title })
    .from(submissions)
    .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
    .where(and(eq(submissions.assignmentId, assignmentId), eq(submissions.userId, userId)))
    .orderBy(desc(submissions.submittedAt))
    .all()
  const first = rows[0]
  return first ? viewOf(first.submission, first.title) : null
}

/** Looking a receipt up by the reference the learner quoted. */
export function submissionByReference(
  reference: string,
  database?: LearningHubDB,
): SubmissionView | null {
  const db = database ?? getDb()
  const row = db
    .select({ submission: submissions, title: assignments.title })
    .from(submissions)
    .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
    .where(eq(submissions.reference, reference.toUpperCase()))
    .all()[0]
  return row ? viewOf(row.submission, row.title) : null
}

/** The teacher's list for one assignment, newest first. */
export function listAssignmentSubmissions(
  assignmentId: number,
  database?: LearningHubDB,
): SubmissionView[] {
  const db = database ?? getDb()
  return db
    .select({ submission: submissions, title: assignments.title })
    .from(submissions)
    .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
    .where(eq(submissions.assignmentId, assignmentId))
    .orderBy(desc(submissions.submittedAt))
    .all()
    .map((row) => viewOf(row.submission, row.title))
}

/** The receipt line the learner copies, from the stored row. */
export function receiptFor(view: SubmissionView): string {
  return receiptLine({
    reference: view.reference,
    assignmentTitle: view.assignmentTitle,
    submittedAt: view.submittedAt,
    fileNames: view.files.map((file) => file.name),
    checksum: view.checksum,
    late: view.late,
    deletedAt: view.deletedAt,
  })
}
