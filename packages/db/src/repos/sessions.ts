/**
 * Learning HUB — Focus session records repository (bundle 5, AMB-900).
 *
 * Session records are shared, privacy-safe data (rule 8). Every write
 * passes through the core `buildSessionRecord`/`applySessionEdit` rules,
 * so the 60-second discard, the edit window and the correction stamp can
 * never differ between surfaces. Deletes are tombstones so the next sync
 * propagates them, and rows keep their `taskLabel` copy when a linked
 * task is deleted (rule 7).
 */
import { and, asc, desc, eq, gte, isNull, lte, sql } from 'drizzle-orm'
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
 * records, tombstones ignored. A record with no interruption facts counts as zero.
 */
export function interruptionsOn(localDate: string, database?: LearningHubDB): number {
  const conn = database ?? getDb()
  const row = conn
    .select({ total: sql<number>`coalesce(sum(${focusSessionRecords.interruptionCount}), 0)` })
    .from(focusSessionRecords)
    .where(and(eq(focusSessionRecords.localDate, localDate), isNull(focusSessionRecords.deletedAt)))
    .get()
  return Number(row?.total ?? 0)
}

/** Full history, oldest first - the journal study log reads this. */
export function listSessionRecords(database?: LearningHubDB): SessionRecordRow[] {
  const conn = database ?? getDb()
  return conn
    .select()
    .from(focusSessionRecords)
    .where(isNull(focusSessionRecords.deletedAt))
    .orderBy(asc(focusSessionRecords.startedAt))
    .all()
}

/**
 * Records between two local calendar dates, either of which may be absent.
 * One query with the bounds pushed down, so a list view does not read every
 * session ever recorded to show the last hundred.
 */
export function listSessionRecordsBetween(
  from: string | null,
  to: string | null,
  database?: LearningHubDB,
): SessionRecordRow[] {
  const conn = database ?? getDb()
  const bounds = [isNull(focusSessionRecords.deletedAt)]
  if (from) bounds.push(gte(focusSessionRecords.localDate, from))
  if (to) bounds.push(lte(focusSessionRecords.localDate, to))
  return conn
    .select()
    .from(focusSessionRecords)
    .where(and(...bounds))
    .orderBy(asc(focusSessionRecords.startedAt))
    .all()
}

/** Records on one local calendar date (the journal's day view). */
export function listSessionsForDay(dayKey: string, database?: LearningHubDB): SessionRecordRow[] {
  const conn = database ?? getDb()
  return conn
    .select()
    .from(focusSessionRecords)
    .where(and(eq(focusSessionRecords.localDate, dayKey), isNull(focusSessionRecords.deletedAt)))
    .orderBy(asc(focusSessionRecords.startedAt))
    .all()
}

export function getSessionRecord(
  id: string,
  database?: LearningHubDB,
): SessionRecordRow | undefined {
  const conn = database ?? getDb()
  return conn
    .select()
    .from(focusSessionRecords)
    .where(and(eq(focusSessionRecords.id, id), isNull(focusSessionRecords.deletedAt)))
    .get()
}

/**
 * Records one finished session. The core builder applies the 60-second
 * discard rule and sums running segments only, so a session it rejects
 * (null) is never stored - the caller answers 204.
 */
export function insertSessionRecord(
  input: Omit<Parameters<typeof buildSessionRecord>[0], 'id'> & {
    id?: string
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
  const { blockId, endedEarly, ...buildInput } = input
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
 * undefined when the id is unknown.
 */
export function editSessionRecord(
  id: string,
  edit: SessionEdit,
  database?: LearningHubDB,
): { record: FocusSessionRecord; correction: boolean } | undefined {
  const conn = database ?? getDb()
  const row = getSessionRecord(id, conn)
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
 * Tombstones a record. Soft delete keeps sync simple: the next push sends
 * the tombstone and other devices drop their copy of the row.
 */
export function deleteSessionRecord(id: string, database?: LearningHubDB): void {
  const conn = database ?? getDb()
  conn
    .update(focusSessionRecords)
    .set({ deletedAt: new Date().toISOString() })
    .where(eq(focusSessionRecords.id, id))
    .run()
}

/** Distinct task labels for the filter menu (most recent first). */
export function listSessionTaskLabels(database?: LearningHubDB): string[] {
  const conn = database ?? getDb()
  const rows = conn
    .select({ taskLabel: focusSessionRecords.taskLabel })
    .from(focusSessionRecords)
    .where(isNull(focusSessionRecords.deletedAt))
    .orderBy(desc(focusSessionRecords.startedAt))
    .all()
  const seen = new Set<string>()
  for (const r of rows) {
    if (r.taskLabel && !seen.has(r.taskLabel)) seen.add(r.taskLabel)
  }
  return [...seen]
}

/**
 * Live records whose local date falls in [from, to] (inclusive), oldest
 * first. Used to name the count before a range delete (AMB-4002 rule 1).
 */
export function listSessionRecordsInRange(
  from: string,
  to: string,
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
      ),
    )
    .orderBy(asc(focusSessionRecords.startedAt))
    .all()
}

/**
 * Deletes (tombstones) every record in a date range after checking the
 * count the user confirmed (AMB-4002 rules 1 and 6). Touches only
 * `focus_session_records`: scenes, packs and habits are never read or
 * written here (rule 5). Throws the core check message when the count
 * is over the cap or differs from what the user was shown.
 */
export function deleteSessionRecordsInRange(
  from: string,
  to: string,
  statedCount: number,
  database?: LearningHubDB,
): number {
  const conn = database ?? getDb()
  const rows = listSessionRecordsInRange(from, to, conn)
  const problem = checkRangeDelete(rows.length, statedCount)
  if (problem) throw new Error(problem)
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
