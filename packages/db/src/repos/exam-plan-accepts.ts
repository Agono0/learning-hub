/**
 * Accepted exam plans (spec 19.24 PLN-321). The decision rules live in
 * `@learning-hub/core/exam-prep` (`previewAccept`); this file stores the decision and answers
 * "was this exam's plan already accepted, and when".
 *
 * Whose acceptance (#8212). The row was keyed on the exam alone, so on a workspace-shared exam date the
 * first member to accept used up the acceptance: every other member was refused with the first
 * member's date, got none of the blocks the plan describes, and was shown the first member's block
 * count, minutes and review count. The exam is shared; accepting it is one person's act. A row now
 * belongs to a seat, `learnerId` NULL being the install's own - the row every install already has and
 * the only row a one-seat install writes.
 *
 * Invariants kept here:
 * - one acceptance per exam per seat (unique index, 806), so a second accept by the same seat can be
 *   refused with that seat's first date instead of creating the blocks twice;
 * - the row is written in the same transaction as the blocks it describes.
 */
import { and, eq, isNull } from 'drizzle-orm'
import type { PlacedAcceptedBlock } from '@learning-hub/core/exam-prep/accept'
import { getDb, type LearningHubDB } from '../client'
import { withTransaction } from '../transaction'
import { examPlanAccepts, plannedBlocks, type ExamPlanAcceptRow } from '../schema'
import { getExamDate, type ExamDateReadOptions } from './exam-dates'

/** Whose acceptance a caller reads or writes (#8212). `learnerId` null is the install's own seat. */
export interface ExamPlanAcceptSeat {
  learnerId: string | null
  /** The workspace the row is written in; null on a personal exam, as the column has always been. */
  workspaceId?: string | null
}

/** The install's own acceptance: the row every install already has. */
export const INSTALL_ACCEPT_SEAT: ExamPlanAcceptSeat = { learnerId: null }

/**
 * The rows this seat names, as a condition rather than a post-hoc filter.
 *
 * Exported because `saved-exam-plans.ts` narrows its acceptance delete with the same condition: a
 * discard must remove the caller's acceptance and no one else's (#8212).
 */
export function acceptSeatOf(seat: ExamPlanAcceptSeat) {
  return seat.learnerId === null
    ? isNull(examPlanAccepts.learnerId)
    : eq(examPlanAccepts.learnerId, seat.learnerId)
}

export interface ExamPlanAcceptInput {
  examId: number
  examTitle: string
  acceptedAt: string
  blockCount: number
  totalMinutes: number
  plannedReviews: number
}

/** This seat's acceptance of the exam's plan, or null when that seat never accepted it. */
export function getPlanAcceptance(
  examId: number,
  opts: { db?: LearningHubDB; scope?: ExamDateReadOptions; seat?: ExamPlanAcceptSeat } = {},
): ExamPlanAcceptRow | null {
  const db = opts.db ?? getDb()
  // Readable while the exam is the caller's (#7089); whose acceptance it is comes from the row (#8212).
  if (opts.scope !== undefined && getExamDate(examId, { ...opts.scope, db }) === null) return null
  const seat = opts.seat ?? INSTALL_ACCEPT_SEAT
  return (
    db
      .select()
      .from(examPlanAccepts)
      .where(and(eq(examPlanAccepts.examId, examId), acceptSeatOf(seat)))
      .get() ?? null
  )
}

/**
 * Record this seat's acceptance. Returns the stored row and whether this call created it: a repeat call
 * by the same seat returns that seat's existing row with `created: false`, so the caller refuses with
 * that date rather than failing on the unique index.
 */
export function recordPlanAcceptance(
  input: ExamPlanAcceptInput,
  opts: { db?: LearningHubDB; seat?: ExamPlanAcceptSeat } = {},
): { row: ExamPlanAcceptRow; created: boolean } {
  const db = opts.db ?? getDb()
  const seat = opts.seat ?? INSTALL_ACCEPT_SEAT
  const existing = getPlanAcceptance(input.examId, { db, seat })
  if (existing) return { row: existing, created: false }
  const [row] = db
    .insert(examPlanAccepts)
    .values({ ...input, learnerId: seat.learnerId, workspaceId: seat.workspaceId ?? null })
    .returning()
    .all()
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
 * A second accept by the same seat returns that seat's acceptance date with `created: false` instead of
 * creating the blocks twice (PLN-321 rule 4); another seat's accept is a separate act (#8212). Blocks
 * carry `source = 'exam-prep'` and the exam id, so the exam they serve stays visible after the
 * acceptance row is read (rule 3). They carry the accepting seat (#8209), so a discard can remove the
 * caller's blocks and leave another member's alone.
 */
export function acceptExamPlan(
  input: AcceptExamPlanInput,
  opts: { db?: LearningHubDB; seat?: ExamPlanAcceptSeat } = {},
): AcceptExamPlanResult {
  const seat = opts.seat ?? INSTALL_ACCEPT_SEAT
  return withTransaction((tx) => {
    const db = tx as unknown as LearningHubDB
    const existing = getPlanAcceptance(input.examId, { db, seat })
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
            // The blocks are the accepting seat's focus time (#8209), so they carry the same seat the
            // acceptance does - which is also what lets a discard remove the caller's blocks only.
            learnerId: seat.learnerId,
            workspaceId: seat.workspaceId ?? null,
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
      { db, seat },
    )
    return { created: true as const, blockCount: input.blocks.length, totalMinutes }
  }, opts.db ?? getDb())
}
