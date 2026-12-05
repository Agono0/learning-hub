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
import { pageShareGrants, pageWorkspaces, workspaceMembers, workspacePages } from '../schema'

export interface WorkspaceGrantRow {
  pageId: string
  pageTitle: string
  principalId: string
  principalKind: 'user' | 'group'
  /**
   * The person's name, when the principal is a member of this workspace. The panel and the page
   * share dialog both printed the principal id here, so an owner revoking access read "usr_01H…"
   * where a name belongs; null means the id is all there is (a removed member, or a group).
   */
  principalName: string | null
  level: 'full' | 'edit' | 'comment' | 'view'
  scope: 'page' | 'tree'
  effect: 'allow' | 'deny'
  expiresAt: number | null
  createdAt: number
  state: GrantState
}

/**
 * The names behind grant principals in one workspace, keyed by actor id (the same shape the page
 * comments handler uses). A grant stores an actor id, so anything that prints a principal prints an
 * id unless it resolves it here; a principal with no active member row keeps its id.
 */
export function grantPrincipalNames(
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): Map<string, string> {
  const db = opts.db ?? getDb()
  const rows = db
    .select({ actorId: workspaceMembers.actorId, displayName: workspaceMembers.displayName })
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), isNull(workspaceMembers.removedAt)))
    .all()
  const nameOf = new Map<string, string>()
  for (const row of rows) if (row.actorId) nameOf.set(row.actorId, row.displayName)
  return nameOf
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
      principalName: workspaceMembers.displayName,
    })
    .from(pageShareGrants)
    .innerJoin(workspacePages, eq(workspacePages.id, pageShareGrants.pageId))
    .leftJoin(
      workspaceMembers,
      and(
        eq(workspaceMembers.actorId, pageShareGrants.principalId),
        eq(workspaceMembers.workspaceId, workspaceId),
        isNull(workspaceMembers.removedAt),
      ),
    )
    .where(eq(workspacePages.workspaceId, workspaceId))
    .orderBy(asc(workspacePages.title), asc(pageShareGrants.createdAt))
    .all()
  return {
    workspaceName: workspace.name,
    grants: rows.map((r) => ({
      pageId: r.pageId,
      pageTitle: r.pageTitle,
      principalId: r.principalId,
      principalKind: r.principalKind,
      principalName: r.principalName ?? null,
      level: r.level,
      scope: r.scope,
      effect: r.effect,
      expiresAt: r.expiresAt ?? null,
      createdAt: r.createdAt,
      state: grantState({ expiresAtMs: r.expiresAt ?? null }, nowMs),
    })),
  }
}
