/**
 * Quarantined index rows (spec 05 KNW-244). The detection, the 30 day window and the "evidence only"
 * rule live in `@learning-hub/core/link-index/recovery`; this file stores what a repair set aside.
 */
import { asc, eq } from 'drizzle-orm'
import {
  quarantineExpired,
  type CorruptionKind,
  type QuarantineRow,
} from '@learning-hub/core/link-index/recovery'
import { getDb, type LearningHubDB } from '../client'
import { linkIndexQuarantine } from '../schema'

export interface QuarantineRecord {
  id: string
  workspaceId: string
  rowKey: string
  pageId: string | null
  reason: CorruptionKind
  payload: string
  quarantinedAt: number
}

const toRecord = (row: typeof linkIndexQuarantine.$inferSelect): QuarantineRecord => ({
  id: row.id,
  workspaceId: row.workspaceId,
  rowKey: row.rowKey,
  pageId: row.pageId,
  reason: row.reason as CorruptionKind,
  payload: row.payload,
  quarantinedAt: row.quarantinedAt,
})

/** Store rows a repair set aside. One row per occurrence key, so a repeat repair updates the date. */
export function quarantineIndexRows(
  input: { workspaceId: string; rows: readonly QuarantineRow[]; pageIds?: readonly string[] },
  db: LearningHubDB = getDb(),
): number {
  if (input.rows.length === 0) return 0
  for (const row of input.rows) {
    db.insert(linkIndexQuarantine)
      .values({
        id: row.id,
        workspaceId: input.workspaceId,
        rowKey: row.id,
        pageId: null,
        reason: row.reason,
        payload: row.row,
        quarantinedAt: row.quarantinedAt,
      })
      .onConflictDoUpdate({
        target: linkIndexQuarantine.id,
        set: { reason: row.reason, payload: row.row, quarantinedAt: row.quarantinedAt },
      })
      .run()
  }
  return input.rows.length
}

/** The quarantine of one workspace, newest first. */
export function listQuarantine(
  workspaceId: string,
  db: LearningHubDB = getDb(),
): QuarantineRecord[] {
  return db
    .select()
    .from(linkIndexQuarantine)
    .where(eq(linkIndexQuarantine.workspaceId, workspaceId))
    .orderBy(asc(linkIndexQuarantine.quarantinedAt))
    .all()
    .map(toRecord)
}

/** Drop the rows past their 30 days, and answer how many went. */
export function pruneQuarantine(
  input: { workspaceId: string; now?: number },
  db: LearningHubDB = getDb(),
): number {
  const now = input.now ?? Date.now()
  const rows = listQuarantine(input.workspaceId, db)
  let removed = 0
  for (const row of rows) {
    if (
      !quarantineExpired(
        {
          id: row.id,
          workspaceId: row.workspaceId,
          row: row.payload,
          reason: row.reason,
          quarantinedAt: row.quarantinedAt,
        },
        now,
      )
    )
      continue
    db.delete(linkIndexQuarantine).where(eq(linkIndexQuarantine.id, row.id)).run()
    removed++
  }
  return removed
}

/** Drop one quarantined row, which is what the undo action on the panel does. */
export function clearQuarantineRow(id: string, db: LearningHubDB = getDb()): void {
  db.delete(linkIndexQuarantine).where(eq(linkIndexQuarantine.id, id)).run()
}
