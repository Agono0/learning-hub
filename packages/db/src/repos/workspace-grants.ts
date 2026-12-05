/**
 * Every page grant in one workspace, for the owner's access grant panel (spec 11 PRM-004, PRM-1070).
 *
 * A read model over `page_share_grants` joined to the pages of one workspace. It adds no table and
 * no column, and it decides nothing: whether a grant is live is core's `grantState`, the same
 * function the per-page grant route uses, so the panel and the page dialog cannot disagree. Revoking
 * is the existing `removePageGrant` behind `DELETE /api/pages/[id]/grants`, so there is one revoke
 * path with one set of guards (the last manager of a page keeps access).
 */
import { and, asc, eq, isNull } from 'drizzle-orm'
import { grantState, type GrantState } from '@learning-hub/core/access/index'
import { getDb, type LearningHubDB } from '../client'
import { pageShareGrants, pageWorkspaces, workspacePages } from '../schema'

export interface WorkspaceGrantRow {
  pageId: string
  pageTitle: string
  principalId: string
  principalKind: 'user' | 'group'
  level: 'full' | 'edit' | 'comment' | 'view'
  scope: 'page' | 'tree'
  effect: 'allow' | 'deny'
  expiresAt: number | null
  createdAt: number
  state: GrantState
}

/** null when the workspace does not exist or was deleted, so a caller answers 404, not an empty list. */
export function listWorkspaceGrants(
  workspaceId: string,
  opts: { db?: LearningHubDB; nowMs?: number } = {},
): { workspaceName: string; grants: WorkspaceGrantRow[] } | null {
  const db = opts.db ?? getDb()
  const nowMs = opts.nowMs ?? Date.now()
  const workspace = db
    .select({ name: pageWorkspaces.name })
    .from(pageWorkspaces)
    .where(and(eq(pageWorkspaces.id, workspaceId), isNull(pageWorkspaces.deletedAt)))
    .get()
  if (!workspace) return null
  const rows = db
    .select({
      pageId: pageShareGrants.pageId,
      pageTitle: workspacePages.title,
      principalId: pageShareGrants.principalId,
      principalKind: pageShareGrants.principalKind,
      level: pageShareGrants.level,
      scope: pageShareGrants.scope,
      effect: pageShareGrants.effect,
      expiresAt: pageShareGrants.expiresAt,
      createdAt: pageShareGrants.createdAt,
    })
    .from(pageShareGrants)
    .innerJoin(workspacePages, eq(workspacePages.id, pageShareGrants.pageId))
    .where(eq(workspacePages.workspaceId, workspaceId))
    .orderBy(asc(workspacePages.title), asc(pageShareGrants.createdAt))
    .all()
  return {
    workspaceName: workspace.name,
    grants: rows.map((r) => ({
      ...r,
      expiresAt: r.expiresAt ?? null,
      state: grantState({ expiresAtMs: r.expiresAt ?? null }, nowMs),
    })),
  }
}
