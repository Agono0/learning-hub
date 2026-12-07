/**
 * The assignment a page is turned in to (issue #5695). The row owns the teachers and the deadline;
 * a turn in reads them here and never from its own request. Rows are read inside their workspace,
 * so another workspace's assignment id reads as missing.
 */
import { and, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { pageAssignments } from '../schema'

export interface PageAssignmentRecord {
  workspaceId: string
  id: string
  title: string
  teacherIds: string[]
  dueAt: number | null
  closesAt: number | null
  zone: string | null
  createdBy: string
  createdAt: number
}

const toRecord = (row: typeof pageAssignments.$inferSelect): PageAssignmentRecord => ({
  workspaceId: row.workspaceId,
  id: row.id,
  title: row.title,
  teacherIds: row.teacherIds,
  dueAt: row.dueAt,
  closesAt: row.closesAt,
  zone: row.zone,
  createdBy: row.createdBy,
  createdAt: row.createdAt,
})

/** One assignment, read inside its workspace. */
export function getPageAssignment(
  input: { workspaceId: string; id: string },
  db: LearningHubDB = getDb(),
): PageAssignmentRecord | null {
  const row = db
    .select()
    .from(pageAssignments)
    .where(
      and(eq(pageAssignments.workspaceId, input.workspaceId), eq(pageAssignments.id, input.id)),
    )
    .get()
  return row ? toRecord(row) : null
}

/** Creates the assignment; answers null when the workspace already has one with this id. */
export function createPageAssignment(
  input: {
    workspaceId: string
    id: string
    title?: string
    teacherIds: string[]
    dueAt?: number | null
    closesAt?: number | null
    zone?: string | null
    createdBy: string
    nowMs: number
  },
  db: LearningHubDB = getDb(),
): PageAssignmentRecord | null {
  if (getPageAssignment(input, db)) return null
  db.insert(pageAssignments)
    .values({
      workspaceId: input.workspaceId,
      id: input.id,
      title: input.title ?? '',
      teacherIds: [...new Set(input.teacherIds)],
      dueAt: input.dueAt ?? null,
      closesAt: input.closesAt ?? null,
      zone: input.zone ?? null,
      createdBy: input.createdBy,
      createdAt: input.nowMs,
    })
    .run()
  return getPageAssignment(input, db)
}
