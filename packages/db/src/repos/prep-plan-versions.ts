/**
 * Exam plan versions (spec 19/03, PLN-125). The drift rules live in `@learning-hub/core/exam-prep`
 * (`detectDrift`); this file stores each regenerated plan and keeps the newest few.
 *
 * Invariants kept here:
 * - a regenerated plan is a new row with its own timestamp, so the previous version stays readable
 *   for comparison (rule 5);
 * - only the newest `PLAN_VERSIONS_KEPT` are kept per exam; older ones are dropped in the same
 *   transaction that writes the new one, and the count dropped is returned (rule 6);
 * - nothing here regenerates or edits a plan: it stores what the caller computed.
 */
import { and, desc, eq, lt, notInArray } from 'drizzle-orm'
import { PLAN_VERSIONS_KEPT } from '@learning-hub/core/exam-prep'
import { getDb, type LearningHubDB } from '../client'
import { withTransaction } from '../transaction'
import { prepPlanVersions, type PrepPlanVersionRow } from '../schema'

export interface SavePlanVersionInput {
  examId: number
  createdAt: string
  mode: string
  inputsHash: string
  inputs: Record<string, unknown>
  plan: Record<string, unknown>
}

export interface SavePlanVersionResult {
  version: PrepPlanVersionRow
  /** Older versions dropped to keep only the newest few (rule 6). */
  dropped: number
}

/** Store one plan version and prune the exam's older ones, in one transaction. */
export function savePlanVersion(
  input: SavePlanVersionInput,
  opts: { db?: LearningHubDB; keep?: number } = {},
): SavePlanVersionResult {
  const keep = opts.keep ?? PLAN_VERSIONS_KEPT
  return withTransaction((tx) => {
    const [version] = tx
      .insert(prepPlanVersions)
      .values({
        examId: input.examId,
        createdAt: input.createdAt,
        mode: input.mode,
        inputsHash: input.inputsHash,
        inputsJson: JSON.stringify(input.inputs),
        planJson: JSON.stringify(input.plan),
      })
      .returning()
      .all()
    const keepIds = tx
      .select({ id: prepPlanVersions.id })
      .from(prepPlanVersions)
      .where(eq(prepPlanVersions.examId, input.examId))
      .orderBy(desc(prepPlanVersions.createdAt), desc(prepPlanVersions.id))
      .limit(keep)
      .all()
      .map((r) => r.id)
    const dropped = tx
      .delete(prepPlanVersions)
      .where(
        keepIds.length
          ? and(eq(prepPlanVersions.examId, input.examId), notInArray(prepPlanVersions.id, keepIds))
          : eq(prepPlanVersions.examId, input.examId),
      )
      .run()
    return { version: version!, dropped: dropped?.changes ?? 0 }
  }, opts.db ?? getDb())
}

/** This exam's versions, newest first, at most `keep`. */
export function listPlanVersions(
  examId: number,
  opts: { db?: LearningHubDB; keep?: number } = {},
): PrepPlanVersionRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(prepPlanVersions)
    .where(eq(prepPlanVersions.examId, examId))
    .orderBy(desc(prepPlanVersions.createdAt), desc(prepPlanVersions.id))
    .limit(opts.keep ?? PLAN_VERSIONS_KEPT)
    .all()
}

/** Versions older than this exam's newest `keep` are dropped; returns how many went. */
export function prunePlanVersions(
  examId: number,
  opts: { db?: LearningHubDB; keep?: number } = {},
): number {
  const db = opts.db ?? getDb()
  const kept = listPlanVersions(examId, { db, keep: opts.keep ?? PLAN_VERSIONS_KEPT })
  const oldestKept = kept[kept.length - 1]
  if (!oldestKept) return 0
  const dropped = db
    .delete(prepPlanVersions)
    .where(
      and(
        eq(prepPlanVersions.examId, examId),
        lt(prepPlanVersions.createdAt, oldestKept.createdAt),
      ),
    )
    .run()
  return dropped?.changes ?? 0
}
