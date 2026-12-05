/**
 * The course change log (spec 21 LMS-167). The rules live in `@learning-hub/core/authoring/log`;
 * this file only appends rows and reads them back. There is no update and no delete on purpose:
 * a correction is a new row, so nothing in this file can rewrite history.
 */
import { asc, eq } from 'drizzle-orm'
import {
  groupAuthoringLog,
  type AuthoringAction,
  type AuthoringLogGroup,
  type AuthoringLogRow,
  type AuthoringTargetKind,
} from '@learning-hub/core/authoring/log'
import { getDb, type LearningHubDB } from '../client'
import { authoringLog } from '../schema'

export interface AuthoringLogInput {
  courseId: number
  version?: string | null
  actorId: string
  action: AuthoringAction
  targetKind?: AuthoringTargetKind | null
  targetId?: string | null
  /** ISO timestamp from the caller's clock, so a test can pin it. */
  at?: string
}

function toRow(row: typeof authoringLog.$inferSelect): AuthoringLogRow {
  return {
    id: row.id,
    courseId: row.courseId,
    version: row.version ?? null,
    actorId: row.actorId,
    action: row.action as AuthoringAction,
    targetKind: (row.targetKind as AuthoringTargetKind | null) ?? null,
    targetId: row.targetId ?? null,
    at: row.at,
  }
}

/** Appends one row. The caller decides the action and what it touched; nothing here edits. */
export function appendAuthoringLog(
  input: AuthoringLogInput,
  database?: LearningHubDB,
): AuthoringLogRow | null {
  const db = database ?? getDb()
  const row = db
    .insert(authoringLog)
    .values({
      courseId: input.courseId,
      version: input.version ?? null,
      actorId: input.actorId,
      action: input.action,
      targetKind: input.targetKind ?? null,
      targetId: input.targetId ?? null,
      at: input.at ?? new Date().toISOString(),
    })
    .returning()
    .get()
  return row ? toRow(row) : null
}

/** Every row for a course, oldest first, which is the order the log reads in. */
export function listAuthoringLog(courseId: number, database?: LearningHubDB): AuthoringLogRow[] {
  const db = database ?? getDb()
  return db
    .select()
    .from(authoringLog)
    .where(eq(authoringLog.courseId, courseId))
    .orderBy(asc(authoringLog.at), asc(authoringLog.id))
    .all()
    .map(toRow)
}

/** The log grouped by version, newest version first (LMS-167 rule 3). */
export function authoringLogByVersion(
  courseId: number,
  database?: LearningHubDB,
): AuthoringLogGroup[] {
  return groupAuthoringLog(listAuthoringLog(courseId, database))
}
