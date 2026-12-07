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
import { and, asc, eq, gte, inArray, isNotNull, isNull, lte, notInArray, sql } from 'drizzle-orm'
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

/** The slot a moved block records it came from, and the key a template placement is matched against. */
function slotKey(date: string, startMinute: number): string {
  return `${date}:${startMinute}`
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
  /**
   * The slot this block was moved out of (`date:startMinute`), carried so a re-place that hands the
   * stored rows back keeps the learner's move (#5598). Absent or null for a block still where it was
   * placed; written straight through to the row.
   */
  movedFrom?: string | null
}

export interface ReplacePlannedBlocksOptions {
  db?: LearningHubDB
  /**
   * Keep the blocks the learner moved to another day where they were put (#5598). Set by a caller
   * that places from the saved plan, which cannot know about a move; off by default, which is the
   * behaviour every existing caller had.
   */
  preserveMoved?: boolean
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
 *
 * A block the learner moved to another day (`moved_from` set, #5598) is the one thing a template
 * rebuild does not own, so a caller placing from the plan passes `preserveMoved`: that row is left
 * out of the delete and left where the learner put it, and the placement for the slot it came from
 * is dropped instead, so the week comes back with one copy of the block rather than one at the
 * origin and one where it was moved to. Two slots are then never placed into: the origin a moved
 * block names, and the slot it now occupies. A re-place that hands the stored rows back (rebalance,
 * reschedule) leaves the option off, because it already holds the moved row and re-places it itself;
 * it carries `movedFrom` through the row instead, so the marker survives its own write. The origin a
 * moved block names is also honoured when the block itself has left the range (moved to another
 * week), so a rebuild does not put a second copy back in a week the block has left.
 */
export function replacePlannedBlocks(
  blocks: readonly PlannedBlockInput[],
  range: { from: string; to: string },
  opts: ReplacePlannedBlocksOptions = {},
): { deleted: number; created: number } {
  return withTransaction((tx) => {
    const inRange = and(gte(plannedBlocks.date, range.from), lte(plannedBlocks.date, range.to))
    const preserve = opts.preserveMoved === true
    const kept = new Map<string, BlockState>()
    /** Ids of the blocks the learner moved here: the rebuild leaves them where they were put. */
    const preserved: number[] = []
    /** Slots the template may not place into: where a moved block came from, and where it now sits. */
    const occupied = new Set<string>()
    for (const row of tx.select().from(plannedBlocks).where(inRange).all()) {
      if (preserve && row.movedFrom != null) {
        preserved.push(row.id)
        occupied.add(row.movedFrom)
        occupied.add(slotKey(row.date, row.startMinute))
      }
      if (row.status == null && row.partialSeconds == null && row.actualSeconds == null) continue
      kept.set(stateKey(row.date, row.startMinute), {
        status: row.status,
        partialSeconds: row.partialSeconds,
        actualSeconds: row.actualSeconds,
      })
    }
    if (preserve && blocks.length) {
      // A moved row can sit outside this range (the learner moved it to another week) while the slot it
      // came from is inside it. Those are found by origin, so the plan does not place a second copy in a
      // week the block has left.
      const origins = tx
        .select({ movedFrom: plannedBlocks.movedFrom })
        .from(plannedBlocks)
        .where(
          inArray(
            plannedBlocks.movedFrom,
            blocks.map((b) => slotKey(b.date, b.startMinute)),
          ),
        )
        .all()
      for (const row of origins) if (row.movedFrom != null) occupied.add(row.movedFrom)
    }
    const deleted = preserved.length
      ? tx
          .delete(plannedBlocks)
          .where(and(inRange, notInArray(plannedBlocks.id, preserved)))
          .run()
      : tx.delete(plannedBlocks).where(inRange).run()
    const removed = deleted?.changes ?? 0
    const placements = blocks.filter((b) => !occupied.has(slotKey(b.date, b.startMinute)))
    if (!placements.length) return { deleted: removed, created: 0 }
    const rows = placements.map((b) => ({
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
      movedFrom: b.movedFrom ?? null,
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
 * Move one block to another day at the slot the caller chose (spec 08.05 AMB-504 rule 3: the night
 * guard's "schedule for tomorrow" is a move of the same block, never a second copy).
 *
 * Only `date`, `start_minute` and `end_minute` change: the row keeps its id, its minutes, its label
 * and its course, so the block that comes back is the block that left. The caller owns the slot and
 * is expected to have looked at the target day; the `(date, start_minute)` index is what refuses a
 * write onto a block that is already there. State is deliberately not cleared here: a block that
 * already has time on it is the caller's to refuse, because state never travels across dates.
 *
 * A move to another day also records where the block came from, once (#5598): `moved_from` holds the
 * `date:startMinute` of the slot it left, a second move keeps the first value, and a rebuild of the
 * week keeps the block where the learner put it instead of re-placing its origin from the template.
 * A move within the same day records nothing, because the template places by day and start minute
 * and the row it would re-create is already refused by that index.
 *
 * Returns the row after the write, or null when the block is gone (nothing is created).
 */
export function movePlannedBlock(
  id: number,
  to: { date: string; startMinute: number; endMinute: number },
  opts: { db?: LearningHubDB } = {},
): PlannedBlockRow | null {
  return withTransaction((tx) => {
    const before = tx.select().from(plannedBlocks).where(eq(plannedBlocks.id, id)).get()
    if (!before) return null
    const set: Partial<PlannedBlockRow> = {
      date: to.date,
      startMinute: to.startMinute,
      endMinute: to.endMinute,
    }
    if (to.date !== before.date) {
      set.movedFrom = before.movedFrom ?? slotKey(before.date, before.startMinute)
    }
    tx.update(plannedBlocks).set(set).where(eq(plannedBlocks.id, id)).run()
    return { ...before, ...set }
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

/** One entry an import decided on (`planImportFromIcs` in core), as the route hands it over. */
export interface PlanImportWrite {
  uid: string
  day: string
  startMinute: number
  endMinute: number
  minutes: number
  title: string
  action: 'add' | 'update' | 'skip' | 'refuse'
}

export interface PlanImportApplied {
  added: number
  updated: number
  unchanged: number
  refused: number
}

/**
 * What the plan holds today, in the shape the import reads it: each block with the UID it was
 * imported from (null when the app placed it). The import needs both halves: the UID decides
 * update-versus-add, and the slot decides whether an item from a file would double-book a block.
 */
export function listPlanImportExisting(
  opts: { db?: LearningHubDB } = {},
): {
  uid: string | null
  day: string
  startMinute: number | null
  minutes: number | null
  title: string
}[] {
  const db = opts.db ?? getDb()
  return db
    .select({
      uid: plannedBlocks.sourceUid,
      day: plannedBlocks.date,
      startMinute: plannedBlocks.startMinute,
      minutes: plannedBlocks.minutes,
      title: plannedBlocks.label,
    })
    .from(plannedBlocks)
    .all()
}

/**
 * Apply an import in one transaction (spec 19.8 PLN-171).
 *
 * `add` inserts a block marked `source: 'import'` with the file's UID on it; `update` rewrites the
 * block that already carries that UID, wherever it sits, so an event edited upstream moves instead of
 * duplicating; `skip` and `refuse` write nothing, and the caller has already shown the learner why.
 * Importing the same file twice is therefore a no-op the second time: the second pass finds every UID
 * and either skips it (unchanged) or updates it (changed).
 */
export function applyPlanImport(
  writes: readonly PlanImportWrite[],
  opts: { zone?: string | null; db?: LearningHubDB } = {},
): PlanImportApplied {
  const applied: PlanImportApplied = { added: 0, updated: 0, unchanged: 0, refused: 0 }
  return withTransaction((tx) => {
    for (const w of writes) {
      if (w.action === 'refuse') {
        applied.refused += 1
        continue
      }
      if (w.action === 'skip') {
        applied.unchanged += 1
        continue
      }
      if (w.action === 'update') {
        tx.update(plannedBlocks)
          .set({
            date: w.day,
            startMinute: w.startMinute,
            endMinute: w.endMinute,
            minutes: w.minutes,
            label: w.title,
            planningZone: opts.zone ?? null,
          })
          .where(eq(plannedBlocks.sourceUid, w.uid))
          .run()
        applied.updated += 1
        continue
      }
      tx.insert(plannedBlocks)
        .values({
          date: w.day,
          startMinute: w.startMinute,
          endMinute: w.endMinute,
          minutes: w.minutes,
          label: w.title,
          courseId: null,
          source: 'import',
          sourceUid: w.uid,
          planningZone: opts.zone ?? null,
        })
        .run()
      applied.added += 1
    }
    return applied
  }, opts.db)
}
