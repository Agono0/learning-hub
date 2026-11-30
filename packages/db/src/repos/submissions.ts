/**
 * Submission persistence (spec LMS-091, LMS-092). The caps and the receipt rules live in
 * `@learning-hub/core/courses`; this file writes `submissions` with the checksum of what arrived, the
 * time, the late mark and a short reference that carries no ids.
 */
import { createHash, randomInt } from 'node:crypto'
import { and, desc, eq } from 'drizzle-orm'
import {
  checkSubmission,
  isLate,
  receiptLine,
  type SubmissionError,
  type SubmissionFile,
} from '@learning-hub/core/courses'
import { getDb, type LearningHubDB } from '../index'
import { assignments, submissions } from '../schema'

const REFERENCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export type SubmissionFailure =
  SubmissionError | { code: 'not_found' } | { code: 'unknown_reference' }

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

/** Handing work in: accepted after the due time too, and marked late rather than refused. */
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
): { ok: true; submission: SubmissionOutcome } | { ok: false; error: SubmissionFailure } {
  const db = database ?? getDb()
  const assignment = db
    .select()
    .from(assignments)
    .where(eq(assignments.id, input.assignmentId))
    .all()[0]
  if (!assignment || assignment.state !== 'published') {
    return { ok: false, error: { code: 'not_found' } }
  }
  const draft = {
    kind: input.kind ?? assignment.submissionKind,
    text: input.text ?? '',
    files: input.files ?? [],
  }
  const error = checkSubmission(draft)
  if (error) return { ok: false, error }
  const checksum = submissionChecksum(draft)
  const reference = makeReference(db)
  const late = isLate(now, assignment.dueAt)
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
      late,
    })
    .returning({ id: submissions.id })
    .all()[0]!
  return { ok: true, submission: { id: row.id, reference, submittedAt: now, late, checksum } }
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
