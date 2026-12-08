/**
 * Planned study blocks (spec 19.2 PLN-110, 19.24 PLN-323). The placement rules live in
 * `@learning-hub/core/planner`; this file stores the blocks a learner confirmed.
 *
 * Whose block (#8209). The table carried `workspace_id` and no learner column, and both unique indexes
 * were global, so a second seat's 09:00 block was refused at the index and an imported file's UID
 * collided across seats. A row now belongs to a seat, `learnerId` NULL being the install's own - the
 * row every install already has and the row a one-seat install writes. **There is no read fallback from
 * a member to the install's rows**, unlike the planner day documents of 804: a day document is a
 * setting, these rows are somebody's plan, and a member who has never planned anything reads an empty
 * week with the action that plans one rather than another person's frame.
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
import type { ContentScope } from './content-scope'
import { withTransaction } from '../transaction'
import { focusSessionRecords, plannedBlocks, type PlannedBlockRow } from '../schema'
import { sessionScope } from './sessions'
import { inCurriculumWorkspace } from './curriculum-scope'

/** Whose block a caller reads or writes (#8209). `learnerId` null is the install's own seat. */
export interface PlannedBlockSeat {
  learnerId: string | null
  /** The workspace the row belongs to; null on the install's own rows, as the column has always been. */
  workspaceId?: string | null
}

/** The install's own blocks: the rows every install already has. */
export const INSTALL_BLOCK_SEAT: PlannedBlockSeat = { learnerId: null }

/**
 * The rows this seat names, as a condition rather than a post-hoc filter.
 *
 * The seat is the **person**, so this matches `learner_id` alone and never the workspace: 769's
 * backfill stamped every row of a one-workspace install with that workspace's id, so a predicate that
 * also required a NULL workspace would hide the owner's whole history the moment it ran. A member's
 * rows are theirs whichever workspace they are standing in, which is also what keeps a block with them
 * when they switch.
 *
 * Exported because `planned-block-removal.ts` and `saved-exam-plans.ts` narrow their deletes with the
 * same rule.
 */
export function blockSeatOf(seat: PlannedBlockSeat) {
  return seat.learnerId === null
    ? isNull(plannedBlocks.learnerId)
    : eq(plannedBlocks.learnerId, seat.learnerId)
}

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
 *
 * A block a person moved is the exception to "a week is replaced": the row carries the day and the
 * slot the template put it on (`movedFromDate`, `movedFromStartMinute`), so a rebuild leaves it
 * where it was moved to and does not place the template's copy back. Without that the move was
 * undone by the next rebuild, which is what the confirmation in the move dialog had to warn about.
 */
export function replacePlannedBlocks(
  blocks: readonly PlannedBlockInput[],
  range: { from: string; to: string },
  opts: { db?: LearningHubDB; seat?: PlannedBlockSeat } = {},
): { deleted: number; created: number } {
  const seat = opts.seat ?? INSTALL_BLOCK_SEAT
  return withTransaction((tx) => {
    const inRange = and(
      gte(plannedBlocks.date, range.from),
      lte(plannedBlocks.date, range.to),
      blockSeatOf(seat),
    )
    const kept = new Map<string, BlockState>()
    // A row a person moved is not the template's to delete. It stays where it was moved to, and the
    // rebuild fills the rest of that day around it rather than putting the block back.
    const movedSlots = new Set<string>()
    // A block moved out of this range is not in `inRange`, so nothing below would keep the template
    // out of the slot it left (#5598): a block moved to another week comes back here as a second
    // copy. Its origin is honoured wherever the row now sits.
    const origins = tx
      .select()
      .from(plannedBlocks)
      .where(
        and(
          isNotNull(plannedBlocks.movedFromDate),
          gte(plannedBlocks.movedFromDate, range.from),
          lte(plannedBlocks.movedFromDate, range.to),
          // A rebuild reads its own seat's origins only: another seat's moved block must not keep
          // this week's template out of a slot (#8209).
          blockSeatOf(seat),
        ),
      )
      .all()
    for (const row of origins) {
      const origin = row.movedFromDate
      if (origin !== null && row.movedFromStartMinute !== null)
        movedSlots.add(stateKey(origin, row.movedFromStartMinute))
    }
    for (const row of tx.select().from(plannedBlocks).where(inRange).all()) {
      if (row.movedFromDate !== null) {
        // Both slots matter: the one the row now occupies (the template must not place a second
        // block on top of it) and the one the template put it on (a rebuild must not put the block
        // back there, or the learner gets the same block twice).
        movedSlots.add(stateKey(row.date, row.startMinute))
        if (row.movedFromStartMinute !== null)
          movedSlots.add(stateKey(row.movedFromDate, row.movedFromStartMinute))
      }
      if (row.status == null && row.partialSeconds == null && row.actualSeconds == null) continue
      kept.set(stateKey(row.date, row.startMinute), {
        status: row.status,
        partialSeconds: row.partialSeconds,
        actualSeconds: row.actualSeconds,
      })
    }
    const deleted = tx
      .delete(plannedBlocks)
      .where(
        and(
          gte(plannedBlocks.date, range.from),
          lte(plannedBlocks.date, range.to),
          isNull(plannedBlocks.movedFromDate),
          blockSeatOf(seat),
        ),
      )
      .run()
    const removed = deleted?.changes ?? 0
    if (!blocks.length) return { deleted: removed, created: 0 }
    const rows = blocks
      .filter((b) => !movedSlots.has(stateKey(b.date, b.startMinute)))
      .map((b) => ({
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
        learnerId: seat.learnerId,
        // The install's own rows keep a NULL workspace, which is the shape their partial index
        // constrains; a member's rows name their workspace, which is the shape theirs does.
        workspaceId: seat.learnerId === null ? null : (seat.workspaceId ?? null),
      }))
    // Nothing left to place: every slot the template would fill is one a moved row already holds, so
    // the rebuild keeps the rows where the person put them and inserts nothing.
    if (!rows.length) return { deleted: removed, created: 0 }
    tx.insert(plannedBlocks).values(rows).run()
    return { deleted: removed, created: rows.length }
  }, opts.db ?? getDb())
}

/** The blocks of a day-key range, in day and start order. */
/**
 * The blocks of one range, for one workspace.
 *
 * `scope` is optional so the callers that have no principal keep working, but every route has one and
 * passes it: a week of planned study is one workspace's time, and another workspace's blocks are not a
 * calendar the caller can see. The predicate is the repo's null-safe workspace rule (#7089).
 */
export function listPlannedBlocks(
  range: { from: string; to: string },
  opts: { db?: LearningHubDB; scope?: ContentScope; seat?: PlannedBlockSeat } = {},
): PlannedBlockRow[] {
  const db = opts.db ?? getDb()
  const seat = opts.seat ?? INSTALL_BLOCK_SEAT
  return db
    .select()
    .from(plannedBlocks)
    .where(
      and(
        gte(plannedBlocks.date, range.from),
        lte(plannedBlocks.date, range.to),
        opts.scope ? inCurriculumWorkspace(plannedBlocks.workspaceId, opts.scope.workspaceId) : undefined,
        // `seat` says whose week it is (#8209). There is deliberately **no fallback** to the install's
        // rows for a member: on a multi-seat install those are the owner's own plan, so a fallback
        // would serve one person's week to another - the same leak as a missing predicate, arriving
        // through a default. A member with no plan reads an empty range and the surface draws the
        // empty state with the action that plans a week, the answer /planner was given in #8106.
        blockSeatOf(seat),
      ),
    )
    .orderBy(asc(plannedBlocks.date), asc(plannedBlocks.startMinute))
    .all()
}

/** Delete every block of one day (PLN-325 rule 5: discarding a plan says how many went). */
export function deletePlannedBlocksOn(
  date: string,
  opts: { db?: LearningHubDB; seat?: PlannedBlockSeat } = {},
): number {
  const db = opts.db ?? getDb()
  const seat = opts.seat ?? INSTALL_BLOCK_SEAT
  const res = db
    .delete(plannedBlocks)
    .where(and(eq(plannedBlocks.date, date), blockSeatOf(seat)))
    .run()
  return res?.changes ?? 0
}

/** One block by id, or null when it is gone (a re-place can remove it). */
export function getPlannedBlock(
  id: number,
  opts: { db?: LearningHubDB; seat?: PlannedBlockSeat } = {},
): PlannedBlockRow | null {
  const db = opts.db ?? getDb()
  const seat = opts.seat ?? INSTALL_BLOCK_SEAT
  // The id comes from the request, so the seat is what makes the row the caller's (#8209): without it
  // a member could read, move, re-state or delete any block in the install by id.
  return (
    db
      .select()
      .from(plannedBlocks)
      .where(and(eq(plannedBlocks.id, id), blockSeatOf(seat)))
      .get() ?? null
  )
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
  opts: { db?: LearningHubDB; times?: PlannedBlockTimes; seat?: PlannedBlockSeat } = {},
): { block: PlannedBlockRow; previousStatus: string | null } | null {
  const seat = opts.seat ?? INSTALL_BLOCK_SEAT
  return withTransaction((tx) => {
    const before = tx
      .select()
      .from(plannedBlocks)
      .where(and(eq(plannedBlocks.id, id), blockSeatOf(seat)))
      .get()
    if (!before) return null
    const set: Partial<PlannedBlockRow> = { status }
    if (opts.times?.partialSeconds !== undefined) set.partialSeconds = opts.times.partialSeconds
    if (opts.times?.actualSeconds !== undefined) set.actualSeconds = opts.times.actualSeconds
    tx.update(plannedBlocks)
      .set(set)
      .where(and(eq(plannedBlocks.id, id), blockSeatOf(seat)))
      .run()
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
 * Returns the row after the write, or null when the block is gone (nothing is created).
 */
export function movePlannedBlock(
  id: number,
  to: { date: string; startMinute: number; endMinute: number },
  opts: { db?: LearningHubDB; seat?: PlannedBlockSeat } = {},
): PlannedBlockRow | null {
  const seat = opts.seat ?? INSTALL_BLOCK_SEAT
  return withTransaction((tx) => {
    const before = tx
      .select()
      .from(plannedBlocks)
      .where(and(eq(plannedBlocks.id, id), blockSeatOf(seat)))
      .get()
    if (!before) return null
    const set: Partial<PlannedBlockRow> = {
      date: to.date,
      startMinute: to.startMinute,
      endMinute: to.endMinute,
      // The day the template placed it on, kept from the first move: a second move does not make the
      // block look like the template's again. `replacePlannedBlocks` reads this to know the row is
      // not its own to delete.
      movedFromDate: before.movedFromDate ?? before.date,
      movedFromStartMinute: before.movedFromStartMinute ?? before.startMinute,
      movedAt: new Date().toISOString(),
    }
    tx.update(plannedBlocks)
      .set(set)
      .where(and(eq(plannedBlocks.id, id), blockSeatOf(seat)))
      .run()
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
  opts: { db?: LearningHubDB; workspaceId?: string | null } = {},
): { seconds: number; anyFullLength: boolean } {
  const db = opts.db ?? getDb()
  const rows = db
    .select({
      seconds: focusSessionRecords.focusedSeconds,
      planned: focusSessionRecords.plannedMinutes,
    })
    .from(focusSessionRecords)
    .where(
      and(
        eq(focusSessionRecords.blockId, String(blockId)),
        isNull(focusSessionRecords.deletedAt),
        // A block's totals are the caller's records on it (#5493). `planned_blocks` carries no
        // workspace column yet, so the block itself is not scoped here; the records it sums are.
        sessionScope(opts.workspaceId ?? null),
      ),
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
  opts: { db?: LearningHubDB; workspaceId?: string | null } = {},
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
        sessionScope(opts.workspaceId ?? null),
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
export function listPlanImportExisting(opts: { db?: LearningHubDB; seat?: PlannedBlockSeat } = {}): {
  uid: string | null
  day: string
  startMinute: number | null
  minutes: number | null
  title: string
}[] {
  const db = opts.db ?? getDb()
  const seat = opts.seat ?? INSTALL_BLOCK_SEAT
  // This seat's blocks only (#8209): the UID decides update-versus-add, so another seat's import of
  // the same file must not make this one think it has already added the event.
  return db
    .select({
      uid: plannedBlocks.sourceUid,
      day: plannedBlocks.date,
      startMinute: plannedBlocks.startMinute,
      minutes: plannedBlocks.minutes,
      title: plannedBlocks.label,
    })
    .from(plannedBlocks)
    .where(blockSeatOf(seat))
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
  opts: { zone?: string | null; db?: LearningHubDB; seat?: PlannedBlockSeat } = {},
): PlanImportApplied {
  const applied: PlanImportApplied = { added: 0, updated: 0, unchanged: 0, refused: 0 }
  const seat = opts.seat ?? INSTALL_BLOCK_SEAT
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
          .where(and(eq(plannedBlocks.sourceUid, w.uid), blockSeatOf(seat)))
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
          learnerId: seat.learnerId,
          workspaceId: seat.learnerId === null ? null : (seat.workspaceId ?? null),
        })
        .run()
      applied.added += 1
    }
    return applied
  }, opts.db)
}
