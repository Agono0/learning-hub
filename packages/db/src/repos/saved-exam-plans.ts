/**
 * Saved exam plans (spec 19.24, PLN-325). The rules live in `@learning-hub/core/exam-prep`
 * (`savedPlanMarks`); this file stores the saved plan and answers what changed since it was
 * computed.
 *
 * Whose plan (#8213). The row used to be keyed on the exam alone, so on a workspace-shared exam date a
 * second member's regenerate replaced the first member's saved plan, its acceptance included, and the
 * first member read the second's assumptions back as their own. A row now belongs to a seat:
 * `learnerId` NULL is the install's own, which is the row every install already has and the only row a
 * one-seat install writes. There is no fallback from a member to the install's plan, unlike a day
 * document: a saved plan is one learner's computed answer, and serving the owner's would state someone
 * else's assumptions and stale marks as this caller's.
 *
 * Invariants kept here:
 * - one saved plan per exam per seat (unique index, 805): recomputing replaces that seat's plan, so a
 *   learner never has two versions of the same plan to choose between (rule 4);
 * - discarding a plan removes the blocks it created and the acceptance that went with them, in one
 *   transaction, and states how many blocks went (rule 5);
 * - nothing here recomputes a plan: reading a stale plan changes no bytes (rule 3).
 */
import { and, desc, eq, gt, isNull, sql } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { getExamDate, type ExamDateReadOptions } from './exam-dates'
import { acceptSeatOf } from './exam-plan-accepts'
import { inCurriculumWorkspace } from './curriculum-scope'
import type { ContentScope } from './content-scope'
import { withTransaction } from '../transaction'
import {
  cards,
  examPlanAccepts,
  plannedBlocks,
  savedExamPlans,
  type SavedExamPlanRow,
} from '../schema'

/** Whose plan a caller reads or writes (#8213). `learnerId` null is the install's own seat. */
export interface SavedExamPlanSeat {
  learnerId: string | null
  /** The workspace the row is written in; null on a personal exam, as the column has always been. */
  workspaceId?: string | null
}

/** The install's own plan: the row every install already has, and the row a one-seat install writes. */
export const INSTALL_PLAN_SEAT: SavedExamPlanSeat = { learnerId: null }

/** The rows this seat names, as a condition rather than a post-hoc filter. */
function seatOf(seat: SavedExamPlanSeat) {
  return seat.learnerId === null
    ? isNull(savedExamPlans.learnerId)
    : eq(savedExamPlans.learnerId, seat.learnerId)
}

export interface SaveExamPlanInput {
  examId: number
  computedAt: string
  /** The plan options and figures it was computed from, stored as JSON. */
  assumptions: Record<string, unknown>
  acceptedAt?: string | null
}

/**
 * Save this seat's plan for the exam, replacing any plan that seat already saved for it.
 *
 * The upsert target is the exam *and* the seat (#8213): "replacing any plan already saved for it" was
 * true of the exam and false of the person, so on a shared exam date it replaced someone else's. The
 * row is looked up and then updated or inserted rather than left to `onConflictDoUpdate`, because the
 * two shapes are told apart by partial indexes and a conflict target cannot name one.
 */
export function saveExamPlan(
  input: SaveExamPlanInput,
  opts: { db?: LearningHubDB; seat?: SavedExamPlanSeat } = {},
): SavedExamPlanRow {
  const db = opts.db ?? getDb()
  const seat = opts.seat ?? INSTALL_PLAN_SEAT
  const values = {
    examId: input.examId,
    computedAt: input.computedAt,
    assumptionsJson: JSON.stringify(input.assumptions),
    acceptedAt: input.acceptedAt ?? null,
    workspaceId: seat.workspaceId ?? null,
  }
  const existing = db
    .select({ id: savedExamPlans.id })
    .from(savedExamPlans)
    .where(and(eq(savedExamPlans.examId, input.examId), seatOf(seat)))
    .get()
  if (existing) {
    return db
      .update(savedExamPlans)
      .set(values)
      .where(eq(savedExamPlans.id, existing.id))
      .returning()
      .get()
  }
  return db
    .insert(savedExamPlans)
    .values({ ...values, learnerId: seat.learnerId })
    .returning()
    .get()
}

/**
 * This seat's plan for the exam, or null when that seat has not saved one.
 *
 * The exam guard is unchanged (#7089): the row is readable while the exam is the caller's. The seat is
 * what the row itself now says (#8213), and there is no fallback to the install's plan - a member who
 * has never saved one gets `null` and computes their own, rather than being shown the owner's
 * assumptions and marks as theirs.
 */
export function getSavedExamPlan(
  examId: number,
  opts: { db?: LearningHubDB; scope?: ExamDateReadOptions; seat?: SavedExamPlanSeat } = {},
): SavedExamPlanRow | null {
  const db = opts.db ?? getDb()
  if (opts.scope !== undefined && getExamDate(examId, { ...opts.scope, db }) === null) return null
  const seat = opts.seat ?? INSTALL_PLAN_SEAT
  return (
    db
      .select()
      .from(savedExamPlans)
      .where(and(eq(savedExamPlans.examId, examId), seatOf(seat)))
      .get() ?? null
  )
}

/** Every saved plan, newest computation first. */
export function listSavedExamPlans(opts: { db?: LearningHubDB } = {}): SavedExamPlanRow[] {
  const db = opts.db ?? getDb()
  return db.select().from(savedExamPlans).orderBy(desc(savedExamPlans.computedAt)).all()
}

export interface DiscardSavedPlanResult {
  /** The saved plan and its acceptance are gone. */
  discarded: boolean
  /** Blocks removed because the plan was accepted (rule 5). */
  blocksRemoved: number
}

/**
 * Discard this exam's saved plan: the saved row, the acceptance and the blocks it created.
 *
 * The acceptance goes too, because a plan that was discarded must be acceptable again; the count of
 * removed blocks is what the screen states. One transaction, so a failure leaves the plan intact.
 *
 * The saved row and the acceptance this deletes are the caller's own (#8213, #8212), so one member's
 * discard no longer takes another member's plan or their acceptance. **The block delete is still by
 * exam id, and that is unfinished on purpose rather than overlooked:** `planned_blocks` cannot say
 * whose focus time a row is until #8209 gives it a seat, and that number is what narrows this
 * statement. Until it lands, a member's discard still removes the exam's blocks - stated here and on
 * #8213, instead of a comment claiming a fix this does not make.
 */
export function discardSavedPlan(
  examId: number,
  opts: { db?: LearningHubDB; seat?: SavedExamPlanSeat } = {},
): DiscardSavedPlanResult {
  const seat = opts.seat ?? INSTALL_PLAN_SEAT
  return withTransaction((tx) => {
    const removedBlocks = tx
      .delete(plannedBlocks)
      .where(and(eq(plannedBlocks.examId, examId), eq(plannedBlocks.source, 'exam-prep')))
      .run()
    tx.delete(examPlanAccepts)
      .where(and(eq(examPlanAccepts.examId, examId), acceptSeatOf(seat)))
      .run()
    const removed = tx
      .delete(savedExamPlans)
      .where(and(eq(savedExamPlans.examId, examId), seatOf(seat)))
      .run()
    return { discarded: (removed?.changes ?? 0) > 0, blocksRemoved: removedBlocks?.changes ?? 0 }
  }, opts.db ?? getDb())
}

/** Cards reviewed after `since`, which is what moves a plan's estimate. */
export function countCardsReviewedSince(
  since: string,
  opts: { db?: LearningHubDB; scope?: ContentScope } = {},
): number {
  const db = opts.db ?? getDb()
  const row = db
    .select({ n: sql<number>`count(*)` })
    .from(cards)
    .where(
      and(
        gt(cards.lastReview, since),
        opts.scope ? inCurriculumWorkspace(cards.workspaceId, opts.scope.workspaceId) : undefined,
      ),
    )
    .get()
  return Number(row?.n ?? 0)
}

/** Cards added after `since`, which a saved plan never saw. */
export function countCardsAddedSince(
  since: string,
  opts: { db?: LearningHubDB; scope?: ContentScope } = {},
): number {
  const db = opts.db ?? getDb()
  const row = db
    .select({ n: sql<number>`count(*)` })
    .from(cards)
    .where(
      and(
        gt(cards.createdAt, since),
        opts.scope ? inCurriculumWorkspace(cards.workspaceId, opts.scope.workspaceId) : undefined,
      ),
    )
    .get()
  return Number(row?.n ?? 0)
}
