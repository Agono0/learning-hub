/**
 * Planned study blocks (spec 19.2 PLN-110, 19.24 PLN-323). The placement rules live in
 * `@learning-hub/core/planner`; this file stores the blocks a learner confirmed.
 *
 * Invariants kept here:
 * - a week is replaced, never edited in place: the delete and the inserts share one transaction, so
 *   a failure leaves the previous week exactly as it was;
 * - two blocks can never start at the same minute on the same day (unique index), which is what
 *   keeps "no overlapping blocks" true in storage as well as in the placement function;
 * - a block's `date` is the learner's own day key, so a block stays on its wall clock across a
 *   daylight-saving change (PLN-271);
 * - the zone that produced that day key is recorded on the row, and the device's own offset is
 *   recorded beside it for diagnosis only (PLN-275). A device offset never moves a day.
 */
import { and, asc, eq, gte, lte } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../index'
import { withTransaction } from '../transaction'
import { plannedBlocks, type PlannedBlockRow } from '../schema'

/** One block to store: the shape `placeWeeklyPlan` returns. */
export interface PlannedBlockInput {
  date: string
  /**
   * The zone that produced `date` (PLN-275). Optional so existing callers keep working; when it
   * is present the row records it, which is what makes two devices' blocks comparable.
   */
  planningZone?: string | null
  /** The device's own offset in minutes east of UTC. Diagnostic only, never used for the day. */
  deviceOffsetMinutes?: number | null
  startMinute: number
  endMinute: number
  minutes: number
  courseId: number | null
  examId?: number | null
  label: string
  source?: string
}

/**
 * Replace every planned block between `from` and `to` (inclusive day keys) with `blocks`.
 *
 * The caller passes the whole week it placed; anything of that week that is not in the list is
 * gone, which is what makes a re-place idempotent instead of additive. Returns how many rows the
 * week holds afterwards.
 */
export function replacePlannedBlocks(
  blocks: readonly PlannedBlockInput[],
  range: { from: string; to: string },
  opts: { db?: LearningHubDB } = {},
): { deleted: number; created: number } {
  return withTransaction((tx) => {
    const deleted = tx
      .delete(plannedBlocks)
      .where(and(gte(plannedBlocks.date, range.from), lte(plannedBlocks.date, range.to)))
      .run()
    const removed = deleted?.changes ?? 0
    if (!blocks.length) return { deleted: removed, created: 0 }
    const rows = blocks.map((b) => ({
      date: b.date,
      planningZone: b.planningZone ?? null,
      deviceOffsetMinutes: b.deviceOffsetMinutes ?? null,
      startMinute: b.startMinute,
      endMinute: b.endMinute,
      minutes: b.minutes,
      courseId: b.courseId,
      examId: b.examId ?? null,
      label: b.label,
      source: b.source ?? 'study-plan',
    }))
    tx.insert(plannedBlocks).values(rows).run()
    return { deleted: removed, created: rows.length }
  }, opts.db ?? getDb())
}

/** The blocks of a day-key range, in day and start order. */
export function listPlannedBlocks(
  range: { from: string; to: string },
  opts: { db?: LearningHubDB } = {},
): PlannedBlockRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(plannedBlocks)
    .where(and(gte(plannedBlocks.date, range.from), lte(plannedBlocks.date, range.to)))
    .orderBy(asc(plannedBlocks.date), asc(plannedBlocks.startMinute))
    .all()
}

/** Delete every block of one day (PLN-325 rule 5: discarding a plan says how many went). */
export function deletePlannedBlocksOn(date: string, opts: { db?: LearningHubDB } = {}): number {
  const db = opts.db ?? getDb()
  const res = db.delete(plannedBlocks).where(eq(plannedBlocks.date, date)).run()
  return res?.changes ?? 0
}
