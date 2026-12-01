/**
 * Accepted exam plans (spec 19.24 PLN-321). The decision rules live in
 * `@learning-hub/core/exam-prep` (`previewAccept`); this file stores the decision and answers
 * "was this exam's plan already accepted, and when".
 *
 * Invariants kept here:
 * - one acceptance per exam (unique index), so a second accept can be refused with the first date
 *   instead of creating the blocks twice;
 * - the row is written in the same transaction as the blocks it describes.
 */
import { eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../index'
import { examPlanAccepts, type ExamPlanAcceptRow } from '../schema'

export interface ExamPlanAcceptInput {
  examId: number
  examTitle: string
  acceptedAt: string
  blockCount: number
  totalMinutes: number
  plannedReviews: number
}

/** The acceptance of this exam's plan, or null when it was never accepted. */
export function getPlanAcceptance(
  examId: number,
  opts: { db?: LearningHubDB } = {},
): ExamPlanAcceptRow | null {
  const db = opts.db ?? getDb()
  return db.select().from(examPlanAccepts).where(eq(examPlanAccepts.examId, examId)).get() ?? null
}

/**
 * Record an acceptance. Returns the stored row and whether this call created it: a repeat call
 * returns the existing row with `created: false`, so the caller refuses with that date rather than
 * failing on the unique index.
 */
export function recordPlanAcceptance(
  input: ExamPlanAcceptInput,
  opts: { db?: LearningHubDB } = {},
): { row: ExamPlanAcceptRow; created: boolean } {
  const db = opts.db ?? getDb()
  const existing = getPlanAcceptance(input.examId, { db })
  if (existing) return { row: existing, created: false }
  const [row] = db.insert(examPlanAccepts).values(input).returning().all()
  return { row: row!, created: true }
}
