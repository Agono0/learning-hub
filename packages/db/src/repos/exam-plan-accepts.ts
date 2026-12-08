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
import type { PlacedAcceptedBlock } from '@learning-hub/core/exam-prep/accept'
import { getDb, type LearningHubDB } from '../client'
import { withTransaction } from '../transaction'
import { examPlanAccepts, plannedBlocks, type ExamPlanAcceptRow } from '../schema'
import { getExamDate, type ExamDateReadOptions } from './exam-dates'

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
  opts: { db?: LearningHubDB; scope?: ExamDateReadOptions } = {},
): ExamPlanAcceptRow | null {
  const db = opts.db ?? getDb()
  // Keyed on the exam, with no scope of its own: readable while that exam is the caller's (#7089).
  if (opts.scope !== undefined && getExamDate(examId, { ...opts.scope, db }) === null) return null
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

/** One accept: the blocks to create and the decision to record, written together or not at all. */
export interface AcceptExamPlanInput {
  examId: number
  examTitle: string
  acceptedAt: string
  plannedReviews: number
  blocks: readonly PlacedAcceptedBlock[]
}

export type AcceptExamPlanResult =
  | { created: true; blockCount: number; totalMinutes: number }
  | { created: false; acceptedAt: string }

/**
 * Accept this exam's plan: create its study blocks and record the acceptance, in one transaction.
 *
 * A second accept returns the first acceptance's date with `created: false` instead of creating the
 * blocks twice (PLN-321 rule 4). Blocks carry `source = 'exam-prep'` and the exam id, so the exam
 * they serve stays visible after the acceptance row is read (rule 3).
 */
export function acceptExamPlan(
  input: AcceptExamPlanInput,
  opts: { db?: LearningHubDB } = {},
): AcceptExamPlanResult {
  return withTransaction((tx) => {
    const db = tx as unknown as LearningHubDB
    const existing = getPlanAcceptance(input.examId, { db })
    if (existing) return { created: false as const, acceptedAt: existing.acceptedAt }
    const totalMinutes = input.blocks.reduce((sum, b) => sum + b.minutes, 0)
    if (input.blocks.length) {
      tx.insert(plannedBlocks)
        .values(
          input.blocks.map((b) => ({
            date: b.date,
            startMinute: b.startMinute,
            endMinute: b.endMinute,
            minutes: b.minutes,
            courseId: null,
            examId: input.examId,
            label: b.label,
            source: 'exam-prep',
          })),
        )
        .run()
    }
    recordPlanAcceptance(
      {
        examId: input.examId,
        examTitle: input.examTitle,
        acceptedAt: input.acceptedAt,
        blockCount: input.blocks.length,
        totalMinutes,
        plannedReviews: input.plannedReviews,
      },
      { db },
    )
    return { created: true as const, blockCount: input.blocks.length, totalMinutes }
  }, opts.db ?? getDb())
}
