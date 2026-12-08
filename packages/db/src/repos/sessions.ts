/**
 * Learning HUB — Focus session records repository (bundle 5, AMB-900).
 *
 * Session records are shared, privacy-safe data (rule 8). Every write
 * passes through the core `buildSessionRecord`/`applySessionEdit` rules,
 * so the 60-second discard, the edit window and the correction stamp can
 * never differ between surfaces. Deletes are tombstones so the next sync
 * propagates them, and rows keep their `taskLabel` copy when a linked
 * task is deleted (rule 7).
 *
 * ## Whose records a call touches (#5493)
 *
 * Every function here takes the workspace it acts for, as a required argument, and filters on it.
 * Before that, each one read or wrote every record in the install: `GET /api/sessions` took no
 * caller and no workspace, and `PATCH`/`DELETE /api/sessions/:id` acted on any id, so a caller
 * holding `session.manage` in one workspace could read and mutate another workspace's study log by
 * id. The argument is required rather than optional so a new call site cannot compile without
 * saying whose rows it means.
 *
 * `null` is the install's own records, which is what a row written before `workspace_id` existed
 * is: a single-device install holds no workspace row at all, and the CLI and MCP hosts act for the
 * install. It is not a wildcard - `eq(column, null)` compiles and never matches, so null is
 * `IS NULL` here, and a caller scoped to one workspace never sees an install row.
 */
import { and, asc, desc, eq, gte, isNull, lte, sql, type SQL } from 'drizzle-orm'
import {
  applySessionEdit,
  buildSessionRecord,
  type FocusSessionRecord,
  type SessionEdit,
} from '@learning-hub/core/focus/session-record'
import { checkRangeDelete } from '@learning-hub/core/focus/session-history'
import { focusSessionRecords } from '../schema'
import { getDb, type LearningHubDB } from '../client'

export type SessionRecordRow = typeof focusSessionRecords.$inferSelect

/**
 * The condition that holds a query to the caller's records: one workspace's, or the install's own
 * when the scope is `null`. Exported because the planner and the analytics readers aggregate the
 * same table from outside this file and must scope it the same way.
 */
export function sessionScope(workspaceId: string | null): SQL {
  return workspaceId === null
    ? isNull(focusSessionRecords.workspaceId)
    : eq(focusSessionRecords.workspaceId, workspaceId)
}

function rowToRecord(row: SessionRecordRow): FocusSessionRecord {
  return {
    id: row.id,
    startedAt: row.startedAt,
    endedAt: row.endedAt,
    localDate: row.localDate,
    plannedMinutes: row.plannedMinutes,
    focusedSeconds: row.focusedSeconds,
    breaks: row.breaks,
    ...(row.taskId ? { taskId: row.taskId } : {}),
    ...(row.taskLabel ? { taskLabel: row.taskLabel } : {}),
    ...(row.courseId ? { courseId: row.courseId } : {}),
    ...(row.rating != null ? { rating: row.rating } : {}),
    ...(row.roomId ? { roomId: row.roomId } : {}),
    ...(row.noteId ? { noteId: row.noteId } : {}),
    ...(row.correctedAt ? { correctedAt: row.correctedAt } : {}),
    ...(row.interruptionCount
      ? {
          interruptions: {
            count: row.interruptionCount,
            totalAwaySeconds: row.totalAwaySeconds ?? 0,
            longestAwaySeconds: row.longestAwaySeconds ?? 0,
          },
        }
      : {}),
    ...(row.sceneName ? { sceneName: row.sceneName } : {}),
    ...(row.habitId ? { habitId: row.habitId } : {}),
    ...(row.endedEarly ? { endedEarly: true } : {}),
    ...(row.restored ? { restored: true } : {}),
    ...(row.interruptionsUntracked ? { interruptionsUntracked: true } : {}),
    ...(row.awaySeconds ? { awaySeconds: row.awaySeconds } : {}),
    ...(row.blockId ? { blockId: row.blockId } : {}),
  }
}

/** A session record that also names the plan block it ran on (F13). */
export type LinkedSessionRecord = FocusSessionRecord & { blockId?: string }

/**
 * Interruptions recorded on one local calendar date: the sum of `interruption_count` over live
 * records in the caller's scope, tombstones ignored. A record with no interruption facts counts as
 * zero.
 */
export function interruptionsOn(
  localDate: string,
  workspaceId: string | null,
  database?: LearningHubDB,
): number {
  const conn = database ?? getDb()
  const row = conn
    .select({ total: sql<number>`coalesce(sum(${focusSessionRecords.interruptionCount}), 0)` })
    .from(focusSessionRecords)
    .where(
      and(
        eq(focusSessionRecords.localDate, localDate),
        isNull(focusSessionRecords.deletedAt),
        sessionScope(workspaceId),
      ),
    )
    .get()
  return Number(row?.total ?? 0)
}

/** Full history in the caller's scope, oldest first - the journal study log reads this. */
export function listSessionRecords(
  workspaceId: string | null,
  database?: LearningHubDB,
): SessionRecordRow[] {
  const conn = database ?? getDb()
  return conn
    .select()
    .from(focusSessionRecords)
    .where(and(isNull(focusSessionRecords.deletedAt), sessionScope(workspaceId)))
    .orderBy(asc(focusSessionRecords.startedAt))
    .all()
}

/**
 * Records between two local calendar dates in the caller's scope, either bound of which may be
 * absent. One query with the bounds pushed down, so a list view does not read every
 * session ever recorded to show the last hundred.
 */
export function listSessionRecordsBetween(
  from: string | null,
  to: string | null,
  workspaceId: string | null,
  database?: LearningHubDB,
): SessionRecordRow[] {
  const conn = database ?? getDb()
  const bounds: SQL[] = [isNull(focusSessionRecords.deletedAt), sessionScope(workspaceId)]
  if (from) bounds.push(gte(focusSessionRecords.localDate, from))
  if (to) bounds.push(lte(focusSessionRecords.localDate, to))
  return conn
    .select()
    .from(focusSessionRecords)
    .where(and(...bounds))
    .orderBy(asc(focusSessionRecords.startedAt))
    .all()
}

/** Records on one local calendar date (the journal's day view), in the caller's scope. */
export function listSessionsForDay(
  dayKey: string,
  workspaceId: string | null,
  database?: LearningHubDB,
): SessionRecordRow[] {
  const conn = database ?? getDb()
  return conn
    .select()
    .from(focusSessionRecords)
    .where(
      and(
        eq(focusSessionRecords.localDate, dayKey),
        isNull(focusSessionRecords.deletedAt),
        sessionScope(workspaceId),
      ),
    )
    .all()
}

/**
 * One record by id, if it is in the caller's scope. A row in another workspace reads as missing,
 * which is the answer an id-addressed resource owes a caller it does not belong to.
 */
export function getSessionRecord(
  id: string,
  workspaceId: string | null,
  database?: LearningHubDB,
): SessionRecordRow | undefined {
  const conn = database ?? getDb()
  return conn
    .select()
    .from(focusSessionRecords)
    .where(
      and(
        eq(focusSessionRecords.id, id),
        isNull(focusSessionRecords.deletedAt),
        sessionScope(workspaceId),
      ),
    )
    .get()
}

/**
 * Records one finished session in the caller's scope. The core builder applies the 60-second
 * discard rule and sums running segments only, so a session it rejects (null) is never stored - the
 * caller answers 204.
 */
export function insertSessionRecord(
  input: Omit<Parameters<typeof buildSessionRecord>[0], 'id'> & {
    id?: string
    /** The workspace the record belongs to; null for the install's own records. */
    workspaceId: string | null
    /** The plan block the session was started from (F13). */
    blockId?: string | null
    /**
     * The caller knows the session ended before its planned length. The core builder derives the
     * flag from focused time alone; a true here wins, so a caller's own fact is never dropped.
     */
    endedEarly?: boolean
  },
  database?: LearningHubDB,
): LinkedSessionRecord | null {
  const { blockId, endedEarly, workspaceId, ...buildInput } = input
  const built = buildSessionRecord({ ...buildInput, id: input.id ?? crypto.randomUUID() })
  if (!built) return null
  const record: LinkedSessionRecord = {
    ...built,
    ...(endedEarly ? { endedEarly: true } : {}),
    ...(blockId ? { blockId } : {}),
  }
  const conn = database ?? getDb()
  conn
    .insert(focusSessionRecords)
    .values({
      id: record.id,
      workspaceId,
      startedAt: record.startedAt,
      endedAt: record.endedAt,
      localDate: record.localDate,
      plannedMinutes: record.plannedMinutes,
      focusedSeconds: record.focusedSeconds,
      breaks: record.breaks,
      taskId: record.taskId ?? null,
      taskLabel: record.taskLabel ?? null,
      courseId: record.courseId ?? null,
      rating: record.rating ?? null,
      roomId: record.roomId ?? null,
      noteId: record.noteId ?? null,
      correctedAt: record.correctedAt ?? null,
      interruptionCount: record.interruptions?.count ?? null,
      totalAwaySeconds: record.interruptions?.totalAwaySeconds ?? null,
      longestAwaySeconds: record.interruptions?.longestAwaySeconds ?? null,
      sceneName: record.sceneName ?? null,
      habitId: record.habitId ?? null,
      endedEarly: record.endedEarly ?? false,
      restored: record.restored ?? false,
      interruptionsUntracked: record.interruptionsUntracked ?? false,
      awaySeconds: record.awaySeconds ?? null,
      blockId: record.blockId ?? null,
      createdAt: new Date().toISOString(),
    })
    .run()
  return record
}

/**
 * Applies an edit through the core window rules. Inside 7 days the length
 * and rating change directly; an older session keeps the change and is
 * stamped `correctedAt` so the log marks it as a correction (rule 4).
 * Returns the updated record and whether it landed as a correction, or
 * undefined when the id is unknown or outside the caller's scope.
 */
export function editSessionRecord(
  id: string,
  edit: SessionEdit,
  workspaceId: string | null,
  database?: LearningHubDB,
): { record: FocusSessionRecord; correction: boolean } | undefined {
  const conn = database ?? getDb()
  const row = getSessionRecord(id, workspaceId, conn)
  if (!row) return undefined
  const { record, correction } = applySessionEdit(rowToRecord(row), edit, new Date())
  conn
    .update(focusSessionRecords)
    .set({
      endedAt: record.endedAt,
      focusedSeconds: record.focusedSeconds,
      rating: record.rating ?? null,
      noteId: record.noteId ?? null,
      correctedAt: record.correctedAt ?? null,
    })
    .where(eq(focusSessionRecords.id, id))
    .run()
  return { record, correction }
}

/**
 * Tombstones a record in the caller's scope. Soft delete keeps sync simple: the next push sends
 * the tombstone and other devices drop their copy of the row. Returns false when the id is unknown
 * or belongs to another workspace, so the route can answer the same 404 the edit route does
 * instead of reporting a delete that never happened.
 */
export function deleteSessionRecord(
  id: string,
  workspaceId: string | null,
  database?: LearningHubDB,
): boolean {
  const conn = database ?? getDb()
  const row = getSessionRecord(id, workspaceId, conn)
  if (!row) return false
  conn
    .update(focusSessionRecords)
    .set({ deletedAt: new Date().toISOString() })
    .where(eq(focusSessionRecords.id, id))
    .run()
  return true
}

/** Distinct task labels for the filter menu (most recent first), in the caller's scope. */
export function listSessionTaskLabels(
  workspaceId: string | null,
  database?: LearningHubDB,
): string[] {
  const conn = database ?? getDb()
  const rows = conn
    .select({ taskLabel: focusSessionRecords.taskLabel })
    .from(focusSessionRecords)
    .where(and(isNull(focusSessionRecords.deletedAt), sessionScope(workspaceId)))
    .orderBy(desc(focusSessionRecords.startedAt))
    .all()
  const seen = new Set<string>()
  for (const r of rows) {
    if (r.taskLabel && !seen.has(r.taskLabel)) seen.add(r.taskLabel)
  }
  return [...seen]
}

/**
 * Live records in the caller's scope whose local date falls in [from, to] (inclusive), oldest
 * first. Used to name the count before a range delete (AMB-4002 rule 1).
 */
export function listSessionRecordsInRange(
  from: string,
  to: string,
  workspaceId: string | null,
  database?: LearningHubDB,
): SessionRecordRow[] {
  const conn = database ?? getDb()
  return conn
    .select()
    .from(focusSessionRecords)
    .where(
      and(
        gte(focusSessionRecords.localDate, from),
        lte(focusSessionRecords.localDate, to),
        isNull(focusSessionRecords.deletedAt),
        sessionScope(workspaceId),
      ),
    )
    .orderBy(asc(focusSessionRecords.startedAt))
    .all()
}

/**
 * Deletes (tombstones) every record in a date range in the caller's scope after checking the
 * count the user confirmed (AMB-4002 rules 1 and 6). Touches only
 * `focus_session_records`: scenes, packs and habits are never read or
 * written here (rule 5). Throws the core check message when the count
 * is over the cap or differs from what the user was shown.
 */
/** A range delete whose stated count does not match what the range holds: the caller's fault. */
export class SessionRangeError extends Error {}

export function deleteSessionRecordsInRange(
  from: string,
  to: string,
  statedCount: number,
  workspaceId: string | null,
  database?: LearningHubDB,
): number {
  const conn = database ?? getDb()
  const rows = listSessionRecordsInRange(from, to, workspaceId, conn)
  const problem = checkRangeDelete(rows.length, statedCount)
  if (problem) throw new SessionRangeError(problem)
  const stamp = new Date().toISOString()
  for (const row of rows) {
    conn
      .update(focusSessionRecords)
      .set({ deletedAt: stamp })
      .where(eq(focusSessionRecords.id, row.id))
      .run()
  }
  return rows.length
}
