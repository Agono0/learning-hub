/**
 * A member's name and color in a page workspace (spec 09 COL-1110 to COL-1115). The rules live in
 * `@learning-hub/core/presence`; this file stores one row per member per workspace, so a member
 * keeps the same color across sessions and a name change replaces the old one.
 */
import { and, asc, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { pageWorkspacePresence } from '../schema'
import type { MemberPresenceRow } from '@learning-hub/core/presence/index'

const toRow = (row: typeof pageWorkspacePresence.$inferSelect): MemberPresenceRow => ({
  memberId: row.memberId,
  displayName: row.displayName ?? '',
  colorIndex: row.colorIndex,
  updatedAtMs: row.updatedAt,
  removedAtMs: row.removedAt,
})

export interface PresenceRecord extends MemberPresenceRow {
  workspaceId: string
  young: boolean
  joinedAtMs: number
}

const toRecord = (row: typeof pageWorkspacePresence.$inferSelect): PresenceRecord => ({
  ...toRow(row),
  workspaceId: row.workspaceId,
  young: row.young,
  joinedAtMs: row.joinedAt,
})

export function getPresence(
  input: { workspaceId: string; memberId: string },
  db: LearningHubDB = getDb(),
): PresenceRecord | null {
  const row = db
    .select()
    .from(pageWorkspacePresence)
    .where(
      and(
        eq(pageWorkspacePresence.workspaceId, input.workspaceId),
        eq(pageWorkspacePresence.memberId, input.memberId),
      ),
    )
    .get()
  return row ? toRecord(row) : null
}

/** Every member of a workspace, in the order they joined. */
export function listPresence(workspaceId: string, db: LearningHubDB = getDb()): PresenceRecord[] {
  return db
    .select()
    .from(pageWorkspacePresence)
    .where(eq(pageWorkspacePresence.workspaceId, workspaceId))
    .orderBy(asc(pageWorkspacePresence.joinedAt), asc(pageWorkspacePresence.memberId))
    .all()
    .map(toRecord)
}

/** Set a member's name or color, keeping the rest of the row as it was. */
export function setPresence(
  input: {
    workspaceId: string
    memberId: string
    displayName?: string | null
    colorIndex?: number | null
    nowMs: number
  },
  db: LearningHubDB = getDb(),
): PresenceRecord {
  const current = getPresence({ workspaceId: input.workspaceId, memberId: input.memberId }, db)
  if (!current) {
    db.insert(pageWorkspacePresence)
      .values({
        workspaceId: input.workspaceId,
        memberId: input.memberId,
        displayName: input.displayName ?? null,
        colorIndex: input.colorIndex ?? null,
        joinedAt: input.nowMs,
        updatedAt: input.nowMs,
      })
      .run()
    return getPresence(
      { workspaceId: input.workspaceId, memberId: input.memberId },
      db,
    ) as PresenceRecord
  }
  db.update(pageWorkspacePresence)
    .set({
      displayName: input.displayName === undefined ? undefined : input.displayName,
      colorIndex: input.colorIndex === undefined ? undefined : input.colorIndex,
      updatedAt: input.nowMs,
    })
    .where(
      and(
        eq(pageWorkspacePresence.workspaceId, input.workspaceId),
        eq(pageWorkspacePresence.memberId, input.memberId),
      ),
    )
    .run()
  return getPresence(
    { workspaceId: input.workspaceId, memberId: input.memberId },
    db,
  ) as PresenceRecord
}
