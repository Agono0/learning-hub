/**
 * Grading persistence (spec LMS-095 to LMS-097). The rules live in `@learning-hub/core/grading`;
 * this file reads and writes `feedback`, `grade_changes`, `regrade_requests` and `gradebook_exports`
 * and builds the export rows. Nothing here compares one learner with another.
 */
import { and, desc, eq } from 'drizzle-orm'
import {
  canRequestRegrade,
  changeRecord,
  checkFeedback,
  editNeedsChange,
  feedbackVisible,
  totalFromPicks,
  type CriterionNote,
  type CriterionPick,
  type ExportRow,
  type FeedbackError,
  type GradeChange,
  type GradingRole,
  type RegradeError,
} from '@learning-hub/core/grading'
import { getDb, type LearningHubDB } from '../client'
import {
  assignments,
  feedback,
  gradeChanges,
  gradebookExports,
  regradeRequests,
  submissions,
} from '../schema'

export type GradingFailure =
  | FeedbackError
  | RegradeError
  | { code: 'not_found' }
  | { code: 'released' }
  | { code: 'already_requested' }

export interface FeedbackView {
  submissionId: number
  picks: CriterionPick[]
  notes: CriterionNote[]
  overallNote: string
  total: number | null
  arithmetic: string | null
  releasedAt: number | null
  releasedBy: string | null
  readAt: number | null
  visible: boolean
}

function viewOf(row: typeof feedback.$inferSelect): FeedbackView {
  const arithmetic = row.picks.length > 0 ? totalFromPicks(row.picks).arithmetic : null
  return {
    submissionId: row.submissionId,
    picks: row.picks,
    notes: row.notes,
    overallNote: row.overallNote,
    total: row.total,
    arithmetic,
    releasedAt: row.releasedAt,
    releasedBy: row.releasedBy,
    readAt: row.readAt,
    visible: feedbackVisible(row),
  }
}

/** The feedback for a version, or null when none was written yet. */
export function feedbackOf(submissionId: number, database?: LearningHubDB): FeedbackView | null {
  const db = database ?? getDb()
  const row = db.select().from(feedback).where(eq(feedback.submissionId, submissionId)).all()[0]
  return row ? viewOf(row) : null
}

/** What the learner may read: released feedback only. */
export function releasedFeedbackOf(
  submissionId: number,
  database?: LearningHubDB,
): FeedbackView | null {
  const view = feedbackOf(submissionId, database)
  return view && view.visible ? view : null
}

/** Writing the draft: allowed until it is released, then only through a recorded change. */
export function saveFeedback(
  input: {
    submissionId: number
    picks: CriterionPick[]
    notes: CriterionNote[]
    overallNote: string
  },
  database?: LearningHubDB,
): { ok: true; total: number } | { ok: false; error: GradingFailure } {
  const db = database ?? getDb()
  const submission = db
    .select({ id: submissions.id })
    .from(submissions)
    .where(eq(submissions.id, input.submissionId))
    .all()[0]
  if (!submission) return { ok: false, error: { code: 'not_found' } }
  const existing = feedbackOf(input.submissionId, db)
  if (existing && editNeedsChange({ releasedAt: existing.releasedAt })) {
    return { ok: false, error: { code: 'released' } }
  }
  const error = checkFeedback({
    submissionId: input.submissionId,
    picks: input.picks,
    notes: input.notes,
    overallNote: input.overallNote,
  })
  if (error) return { ok: false, error }
  const { total } = totalFromPicks(input.picks)
  const values = {
    picks: input.picks,
    notes: input.notes,
    overallNote: input.overallNote,
    total,
  }
  if (existing) {
    db.update(feedback).set(values).where(eq(feedback.submissionId, input.submissionId)).run()
  } else {
    db.insert(feedback)
      .values({ submissionId: input.submissionId, ...values })
      .run()
  }
  return { ok: true, total }
}

/** One action releases the feedback, and after it the learner can read it. */
export function releaseFeedback(
  submissionId: number,
  releasedBy: string,
  now: number = Date.now(),
  database?: LearningHubDB,
): { ok: true; total: number } | { ok: false; error: GradingFailure } {
  const db = database ?? getDb()
  const view = feedbackOf(submissionId, db)
  if (!view) return { ok: false, error: { code: 'not_found' } }
  if (view.visible) return { ok: false, error: { code: 'released' } }
  const error = checkFeedback({
    submissionId,
    picks: view.picks,
    notes: view.notes,
    overallNote: view.overallNote,
  })
  if (error) return { ok: false, error }
  db.update(feedback)
    .set({ releasedAt: now, releasedBy, total: view.total ?? totalFromPicks(view.picks).total })
    .where(eq(feedback.submissionId, submissionId))
    .run()
  return { ok: true, total: view.total ?? totalFromPicks(view.picks).total }
}

/** A learner marking the feedback read, once. */
export function markFeedbackRead(
  submissionId: number,
  now: number = Date.now(),
  database?: LearningHubDB,
): boolean {
  const db = database ?? getDb()
  const view = feedbackOf(submissionId, db)
  if (!view || !view.visible || view.readAt !== null) return false
  db.update(feedback).set({ readAt: now }).where(eq(feedback.submissionId, submissionId)).run()
  return true
}

/** A regrade: keeps the earlier total in the history and updates the current one. */
export function regrade(
  input: {
    submissionId: number
    newTotal: number
    reason: string
    actorId: string
    role: GradingRole
    now?: number
  },
  database?: LearningHubDB,
): { ok: true; change: GradeChange } | { ok: false; error: GradingFailure } {
  const db = database ?? getDb()
  const now = input.now ?? Date.now()
  const row = db
    .select({ submission: submissions, maximum: assignments.pointsMax })
    .from(submissions)
    .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
    .where(eq(submissions.id, input.submissionId))
    .all()[0]
  if (!row) return { ok: false, error: { code: 'not_found' } }
  const view = feedbackOf(input.submissionId, db)
  const previousTotal = view?.total ?? 0
  const made = changeRecord({
    submissionId: input.submissionId,
    previousTotal,
    newTotal: input.newTotal,
    reason: input.reason,
    actorId: input.actorId,
    role: input.role,
    pointsMax: row.maximum ?? 0,
    now,
  })
  if (!made.ok) return made
  db.insert(gradeChanges).values(made.change).run()
  if (view) {
    db.update(feedback)
      .set({ total: input.newTotal })
      .where(eq(feedback.submissionId, input.submissionId))
      .run()
  }
  return { ok: true, change: made.change }
}

/** The history behind a current value, newest first. */
export function changesOf(submissionId: number, database?: LearningHubDB): GradeChange[] {
  const db = database ?? getDb()
  return db
    .select()
    .from(gradeChanges)
    .where(eq(gradeChanges.submissionId, submissionId))
    .orderBy(desc(gradeChanges.createdAt))
    .all()
}

/** A learner asks for a regrade once per assignment, and the request is shown to the teacher. */
export function requestRegrade(
  input: { submissionId: number; note: string },
  now: number = Date.now(),
  database?: LearningHubDB,
): { ok: true } | { ok: false; error: GradingFailure } {
  const db = database ?? getDb()
  const existing = db
    .select()
    .from(regradeRequests)
    .where(eq(regradeRequests.submissionId, input.submissionId))
    .all()
  if (!canRequestRegrade(existing)) return { ok: false, error: { code: 'already_requested' } }
  db.insert(regradeRequests)
    .values({ submissionId: input.submissionId, note: input.note, state: 'open', createdAt: now })
    .run()
  return { ok: true }
}

export function regradeRequestOf(
  submissionId: number,
  database?: LearningHubDB,
): { note: string; state: string; createdAt: number } | null {
  const db = database ?? getDb()
  const row = db
    .select()
    .from(regradeRequests)
    .where(eq(regradeRequests.submissionId, submissionId))
    .all()[0]
  return row ? { note: row.note, state: row.state, createdAt: row.createdAt } : null
}

/** The rows the export writes, one per submission, with an empty total when nothing is released. */
export function gradebookRows(courseId: number, database?: LearningHubDB): ExportRow[] {
  const db = database ?? getDb()
  return db
    .select({
      submission: submissions,
      assignmentTitle: assignments.title,
      maximum: assignments.pointsMax,
      assignmentZone: assignments.zone,
      total: feedback.total,
      releasedAt: feedback.releasedAt,
    })
    .from(submissions)
    .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
    .leftJoin(feedback, eq(feedback.submissionId, submissions.id))
    .where(eq(assignments.courseId, courseId))
    .all()
    .map((row) => ({
      learner: row.submission.userId,
      assignment: row.assignmentTitle,
      submittedAt: row.submission.submittedAt,
      zone: row.assignmentZone ?? 'UTC',
      late: row.submission.late,
      total: row.releasedAt !== null ? (row.total ?? null) : null,
      maximum: row.maximum ?? 0,
      releaseState: row.releasedAt !== null ? ('released' as const) : ('not_released' as const),
    }))
}

/** Every export is recorded with the teacher, the course and the row count. */
export function recordExport(
  input: { courseId: number; actorId: string; rowCount: number },
  now: number = Date.now(),
  database?: LearningHubDB,
): void {
  const db = database ?? getDb()
  db.insert(gradebookExports)
    .values({
      courseId: input.courseId,
      actorId: input.actorId,
      rowCount: input.rowCount,
      createdAt: now,
    })
    .run()
}

export function exportsOf(courseId: number, database?: LearningHubDB): number {
  const db = database ?? getDb()
  return db
    .select({ id: gradebookExports.id })
    .from(gradebookExports)
    .where(and(eq(gradebookExports.courseId, courseId)))
    .all().length
}
