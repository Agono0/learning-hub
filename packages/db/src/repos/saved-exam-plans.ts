/**
 * Saved exam plans (spec 19.24, PLN-325). The rules live in `@learning-hub/core/exam-prep`
 * (`savedPlanMarks`); this file stores the saved plan and answers what changed since it was
 * computed.
 *
 * Invariants kept here:
 * - one saved plan per exam (unique index): recomputing replaces it, so a learner never has two
 *   versions of the same plan to choose between (rule 4);
 * - discarding a plan removes the blocks it created and the acceptance that went with them, in one
 *   transaction, and states how many blocks went (rule 5);
 * - nothing here recomputes a plan: reading a stale plan changes no bytes (rule 3).
 */
import { and, desc, eq, gt, sql } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { getExamDate, type ExamDateReadOptions } from './exam-dates'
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

export interface SaveExamPlanInput {
  examId: number
  computedAt: string
  /** The plan options and figures it was computed from, stored as JSON. */
  assumptions: Record<string, unknown>
  acceptedAt?: string | null
}

/** Save this exam's plan, replacing any plan already saved for it. */
export function saveExamPlan(
  input: SaveExamPlanInput,
  opts: { db?: LearningHubDB } = {},
): SavedExamPlanRow {
  const db = opts.db ?? getDb()
  const values = {
    examId: input.examId,
    computedAt: input.computedAt,
    assumptionsJson: JSON.stringify(input.assumptions),
    acceptedAt: input.acceptedAt ?? null,
  }
  return db
    .insert(savedExamPlans)
    .values(values)
    .onConflictDoUpdate({ target: savedExamPlans.examId, set: values })
    .returning()
    .get()
}

/** The plan saved for this exam, or null when the learner has not saved one. */
export function getSavedExamPlan(
  examId: number,
  opts: { db?: LearningHubDB; scope?: ExamDateReadOptions } = {},
): SavedExamPlanRow | null {
  const db = opts.db ?? getDb()
  // The row is keyed on the exam and carries nothing that says whose it is, so it is the caller's only
  // while that exam is (#7089). Same rule as the guard, read from the same place.
  if (opts.scope !== undefined && getExamDate(examId, { ...opts.scope, db }) === null) return null
  return db.select().from(savedExamPlans).where(eq(savedExamPlans.examId, examId)).get() ?? null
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
 */
export function discardSavedPlan(
  examId: number,
  opts: { db?: LearningHubDB } = {},
): DiscardSavedPlanResult {
  return withTransaction((tx) => {
    const removedBlocks = tx
      .delete(plannedBlocks)
      .where(and(eq(plannedBlocks.examId, examId), eq(plannedBlocks.source, 'exam-prep')))
      .run()
    tx.delete(examPlanAccepts).where(eq(examPlanAccepts.examId, examId)).run()
    const removed = tx.delete(savedExamPlans).where(eq(savedExamPlans.examId, examId)).run()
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
