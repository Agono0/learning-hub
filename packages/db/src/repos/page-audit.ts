/**
 * The page audit log (spec 04 PGS-560 to PGS-562): append one row per change, read them newest
 * first for a page or for the whole workspace.
 */
import { and, desc, eq, inArray, lt } from 'drizzle-orm'
import type { AuditAction } from '@learning-hub/core/pages/audit'
import { getDb, type LearningHubDB } from '../client'
import { pageAuditLog } from '../schema'

export interface AuditEntry {
  id: string
  pageId: string
  action: AuditAction
  actorId: string
  detail: string | null
  createdAt: number
}

export const AUDIT_PAGE_LIMIT = 50
export const AUDIT_WORKSPACE_LIMIT = 100

/** Record one change. `detail` is short and human: the new title, the field names, the reason. */
export function appendPageAudit(input: {
  workspaceId: string
  pageId: string
  action: AuditAction
  actorId?: string
  detail?: string | null
  now?: number
  db?: LearningHubDB
}): AuditEntry {
  const db = input.db ?? getDb()
  const now = input.now ?? Date.now()
  // Two changes in the same millisecond must still be two rows.
  const id = `${input.pageId}-${input.action}-${now}-${Math.random().toString(36).slice(2, 8)}`
  const row = {
    id,
    workspaceId: input.workspaceId,
    pageId: input.pageId,
    actorId: input.actorId ?? 'local',
    action: input.action,
    detail: input.detail ?? null,
    createdAt: now,
  }
  db.insert(pageAuditLog).values(row).run()
  return {
    id,
    pageId: input.pageId,
    action: input.action,
    actorId: row.actorId,
    detail: row.detail,
    createdAt: now,
  }
}

const toEntry = (r: typeof pageAuditLog.$inferSelect): AuditEntry => ({
  id: r.id,
  pageId: r.pageId,
  action: r.action as AuditAction,
  actorId: r.actorId,
  detail: r.detail,
  createdAt: r.createdAt,
})

/** The newest rows of one page, or the page before `before` when paging. */
export function listPageAudit(
  pageId: string,
  options: { limit?: number; before?: number } = {},
  db: LearningHubDB = getDb(),
): AuditEntry[] {
  const limit = options.limit ?? AUDIT_PAGE_LIMIT
  const where =
    options.before === undefined
      ? eq(pageAuditLog.pageId, pageId)
      : and(eq(pageAuditLog.pageId, pageId), lt(pageAuditLog.createdAt, options.before))
  return db
    .select()
    .from(pageAuditLog)
    .where(where)
    .orderBy(desc(pageAuditLog.createdAt))
    .limit(limit)
    .all()
    .map(toEntry)
}

/** The newest rows of a whole workspace. Named apart from the admin audit in workspace-admin. */
export function listAuditForWorkspace(
  workspaceId: string,
  options: { limit?: number; before?: number } = {},
  db: LearningHubDB = getDb(),
): AuditEntry[] {
  const limit = options.limit ?? AUDIT_WORKSPACE_LIMIT
  const where =
    options.before === undefined
      ? eq(pageAuditLog.workspaceId, workspaceId)
      : and(eq(pageAuditLog.workspaceId, workspaceId), lt(pageAuditLog.createdAt, options.before))
  return db
    .select()
    .from(pageAuditLog)
    .where(where)
    .orderBy(desc(pageAuditLog.createdAt))
    .limit(limit)
    .all()
    .map(toEntry)
}

/**
 * Who the log recorded deleting each of these pages (PGS-004 rule 7).
 *
 * One actor per root page, taken from the newest `trash` row for it, so a page trashed twice answers
 * with the deletion the trash list is showing. A root with no row is absent from the map rather than
 * mapped to null: the caller decides what an unattributed deletion means.
 */
export function trashedByForPages(
  workspaceId: string,
  pageIds: readonly string[],
  db: LearningHubDB = getDb(),
): Map<string, string | null> {
  const out = new Map<string, string | null>()
  if (pageIds.length === 0) return out
  const rows = db
    .select({ pageId: pageAuditLog.pageId, actorId: pageAuditLog.actorId })
    .from(pageAuditLog)
    .where(
      and(
        eq(pageAuditLog.workspaceId, workspaceId),
        eq(pageAuditLog.action, 'trash'),
        inArray(pageAuditLog.pageId, [...pageIds]),
      ),
    )
    .orderBy(desc(pageAuditLog.createdAt))
    .all()
  for (const row of rows) if (!out.has(row.pageId)) out.set(row.pageId, row.actorId)
  return out
}
