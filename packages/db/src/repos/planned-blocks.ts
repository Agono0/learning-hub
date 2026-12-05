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
import { and, asc, eq, gte, isNotNull, isNull, lte, sql } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { withTransaction } from '../transaction'
import { focusSessionRecords, plannedBlocks, type PlannedBlockRow } from '../schema'

interface BlockState {
  status: string | null
  partialSeconds: number | null
  actualSeconds: number | null
}

const NO_STATE: BlockState = { status: null, partialSeconds: null, actualSeconds: null }

function stateKey(date: string, startMinute: number): string {
  return `${date}|${startMinute}`
}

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
 *
 * Block state (`status`, `partial_seconds`, `actual_seconds`) survives the replace, keyed by
 * `(date, startMinute)`: an inserted block that starts at the same minute of the same day as a
 * block it replaces takes that block's state. A block that moved to another start minute, or to
 * another date, keeps its time but loses its state and reads as planned again, on purpose: the
 * minutes that were focused belong to the slot they were focused in. State is never carried
 * across dates.
 */
export function replacePlannedBlocks(
  blocks: readonly PlannedBlockInput[],
  range: { from: string; to: string },
  opts: { db?: LearningHubDB } = {},
): { deleted: number; created: number } {
  return withTransaction((tx) => {
    const inRange = and(gte(plannedBlocks.date, range.from), lte(plannedBlocks.date, range.to))
    const kept = new Map<string, BlockState>()
    for (const row of tx.select().from(plannedBlocks).where(inRange).all()) {
      if (row.status == null && row.partialSeconds == null && row.actualSeconds == null) continue
      kept.set(stateKey(row.date, row.startMinute), {
        status: row.status,
        partialSeconds: row.partialSeconds,
        actualSeconds: row.actualSeconds,
      })
    }
    const deleted = tx
      .delete(plannedBlocks)
      .where(and(gte(plannedBlocks.date, range.from), lte(plannedBlocks.date, range.to)))
      .run()
    const removed = deleted?.changes ?? 0
    if (!blocks.length) return { deleted: removed, created: 0 }
    const rows = blocks.map((b) => ({
      ...(kept.get(stateKey(b.date, b.startMinute)) ?? NO_STATE),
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

/** One block by id, or null when it is gone (a re-place can remove it). */
export function getPlannedBlock(
  id: number,
  opts: { db?: LearningHubDB } = {},
): PlannedBlockRow | null {
  const db = opts.db ?? getDb()
  return db.select().from(plannedBlocks).where(eq(plannedBlocks.id, id)).get() ?? null
}

/** The seconds a block's session writes carry (F15). Omitted fields are left as they are. */
export interface PlannedBlockTimes {
  partialSeconds?: number | null
  actualSeconds?: number | null
}

/**
 * Set one block's status (F14: 'in-progress' when a session starts on it; F15: 'done' or
 * 'in-progress' with the seconds when one ends). Returns the row after the write and the status it
 * held before, so the caller can tell a first session from a second one without a separate read;
 * null when the block is gone, in which case nothing is created. Start and end minutes are never
 * touched, and seconds change only when `times` names them.
 */
export function setPlannedBlockStatus(
  id: number,
  status: string | null,
  opts: { db?: LearningHubDB; times?: PlannedBlockTimes } = {},
): { block: PlannedBlockRow; previousStatus: string | null } | null {
  return withTransaction((tx) => {
    const before = tx.select().from(plannedBlocks).where(eq(plannedBlocks.id, id)).get()
    if (!before) return null
    const set: Partial<PlannedBlockRow> = { status }
    if (opts.times?.partialSeconds !== undefined) set.partialSeconds = opts.times.partialSeconds
    if (opts.times?.actualSeconds !== undefined) set.actualSeconds = opts.times.actualSeconds
    tx.update(plannedBlocks).set(set).where(eq(plannedBlocks.id, id)).run()
    return { block: { ...before, ...set }, previousStatus: before.status }
  }, opts.db ?? getDb())
}

/**
 * The focused seconds of every kept session record that was started on a block, and whether any of
 * them ended at or past its planned length. The write back reads this instead of adding to the
 * block, so a record counted twice is still counted once (F15: the key is the session record).
 */
export function blockSessionTotals(
  blockId: number,
  opts: { db?: LearningHubDB } = {},
): { seconds: number; anyFullLength: boolean } {
  const db = opts.db ?? getDb()
  const rows = db
    .select({
      seconds: focusSessionRecords.focusedSeconds,
      planned: focusSessionRecords.plannedMinutes,
    })
    .from(focusSessionRecords)
    .where(
      and(eq(focusSessionRecords.blockId, String(blockId)), isNull(focusSessionRecords.deletedAt)),
    )
    .all()
  return {
    seconds: rows.reduce((sum, r) => sum + r.seconds, 0),
    anyFullLength: rows.some((r) => r.seconds >= r.planned * 60),
  }
}

/**
 * Seconds focused on a block that no longer exists, per day (F15 rule 4). A record keeps its
 * `block_id` when its block is deleted or replaced; those minutes are the day's unassigned time.
 * Records with no block at all are not counted: they never claimed one.
 */
export function unassignedSecondsByDay(
  range: { from: string; to: string },
  opts: { db?: LearningHubDB } = {},
): { date: string; seconds: number }[] {
  const db = opts.db ?? getDb()
  return db
    .select({
      date: focusSessionRecords.localDate,
      seconds: sql<number>`sum(${focusSessionRecords.focusedSeconds})`,
    })
    .from(focusSessionRecords)
    .where(
      and(
        isNotNull(focusSessionRecords.blockId),
        isNull(focusSessionRecords.deletedAt),
        gte(focusSessionRecords.localDate, range.from),
        lte(focusSessionRecords.localDate, range.to),
        sql`not exists (select 1 from ${plannedBlocks} where cast(${plannedBlocks.id} as text) = ${focusSessionRecords.blockId})`,
      ),
    )
    .groupBy(focusSessionRecords.localDate)
    .orderBy(asc(focusSessionRecords.localDate))
    .all()
}
