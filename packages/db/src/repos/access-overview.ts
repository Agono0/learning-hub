/**
 * The access overview read model (spec 11.103, PRM-1070 to PRM-1079).
 *
 * This file is the only thing that turns storage into the overview's input shapes, and it adds no
 * table and no column: the rows come from `workspace_members` + `workspaces` (tenant membership)
 * and from `page_workspace_members` + `page_workspaces` + `workspace_pages` +
 * `page_share_grants` (the page world, where items and grants actually live). The decision stays in
 * `packages/core/src/access/overview.ts` and the resolver it reuses
 * (`packages/core/src/access/effective-role.ts`), so the overview cannot become a second, more
 * generous answer to the same question.
 *
 * Two writes live here because PRM-1075 and PRM-1073 need them:
 *
 * - an admin's read of someone's overview is written to `workspace_audit_log` BEFORE the view is
 *   returned (PRM-1075 rule 4), so a read that happened can never be missing from the record;
 * - the person's own export writes one line in their own activity (PRM-1073 rule 5).
 */
import { and, eq, inArray, isNull } from 'drizzle-orm'
import {
  OVERVIEW_AUDIT_ACTIONS,
  buildOverview,
  pageRoles,
  type OverviewGrant,
  type OverviewPage,
  type OverviewRow,
  type OverviewWorkspace,
  type PageRole,
  type MembershipState,
  type WorkspaceState,
} from '@learning-hub/core/access/overview'
import { isBuiltinRole, type BuiltinRole } from '@learning-hub/core/workspace'
import { getDb, type LearningHubDB } from '../client'
import {
  pageShareGrants,
  pageWorkspaceMembers,
  pageWorkspaces,
  workspaceAuditLog,
  workspaceMembers,
  workspacePages,
  workspaceRoles,
  workspaces,
} from '../schema'
import { ValidationError } from '../review-service'

type Opts = { db?: LearningHubDB; nowMs?: number }

export interface AccessOverviewRead {
  rows: OverviewRow[]
  workspaces: OverviewWorkspace[]
  /** Items per page workspace, already filtered to the ones this person can read. */
  items: Map<string, PageRole[]>
  pages: Map<string, OverviewPage[]>
}

function membershipState(raw: string): MembershipState {
  if (raw === 'suspended') return 'suspended'
  if (raw === 'invited') return 'invited'
  return 'active'
}

function workspaceState(raw: string): WorkspaceState {
  return raw === 'active' ? 'active' : 'archived'
}

/** A custom role resolves to the built-in role it copies, since a row must show a role a check knows. */
function builtinRoleOf(
  db: LearningHubDB,
  workspaceId: string,
  raw: string,
  cache: Map<string, BuiltinRole | null>,
): BuiltinRole | null {
  if (isBuiltinRole(raw)) return raw
  if (cache.has(raw)) return cache.get(raw)!
  const row = db
    .select({ baseRole: workspaceRoles.baseRole })
    .from(workspaceRoles)
    .where(and(eq(workspaceRoles.workspaceId, workspaceId), eq(workspaceRoles.id, raw)))
    .get()
  const role = row && isBuiltinRole(row.baseRole) ? row.baseRole : null
  cache.set(raw, role)
  return role
}

/**
 * Everything one person can reach. `principalId` is an account actor id - the same id
 * `workspace_members.actor_id` and `page_workspace_members.principal_id` carry - so a session
 * resolves to exactly one principal in both worlds.
 */
export function readAccessOverview(
  input: { principalId: string; linkOnlyPageIds?: readonly string[] },
  opts: Opts = {},
): AccessOverviewRead {
  const db = opts.db ?? getDb()
  const nowMs = opts.nowMs ?? Date.now()
  if (!input.principalId) throw new ValidationError('no principal')

  const listed: OverviewWorkspace[] = []

  // Tenant workspaces: a member row that has not been removed.
  const tenantRows = db
    .select({
      id: workspaces.id,
      name: workspaces.name,
      state: workspaces.state,
      role: workspaceMembers.role,
      memberState: workspaceMembers.state,
      removedAt: workspaceMembers.removedAt,
    })
    .from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaces.id, workspaceMembers.workspaceId))
    .where(
      and(
        eq(workspaceMembers.actorId, input.principalId),
        isNull(workspaceMembers.removedAt),
        isNull(workspaces.deletedAt),
      ),
    )
    .all()
  const roleCache = new Map<string, BuiltinRole | null>()
  for (const row of tenantRows) {
    listed.push({
      id: row.id,
      name: row.name,
      kind: 'workspace',
      state: workspaceState(row.state),
      membership: membershipState(row.memberState),
      role: builtinRoleOf(db, row.id, row.role, roleCache),
    })
  }

  // Page workspaces: the world where items and grants live.
  const pageWorkspaceRows = db
    .select({
      id: pageWorkspaces.id,
      name: pageWorkspaces.name,
      state: pageWorkspaceMembers.state,
      role: pageWorkspaceMembers.role,
    })
    .from(pageWorkspaceMembers)
    .innerJoin(pageWorkspaces, eq(pageWorkspaces.id, pageWorkspaceMembers.workspaceId))
    .where(
      and(
        eq(pageWorkspaceMembers.principalId, input.principalId),
        isNull(pageWorkspaces.deletedAt),
      ),
    )
    .all()
  for (const row of pageWorkspaceRows) {
    listed.push({
      id: row.id,
      name: row.name,
      kind: 'page-workspace',
      state: 'active',
      membership: membershipState(row.state),
      role: isBuiltinRole(row.role) ? row.role : null,
    })
  }

  const pagesByWorkspace = new Map<string, OverviewPage[]>()
  const grantsByWorkspace = new Map<string, OverviewGrant[]>()
  for (const ws of listed) {
    if (ws.kind !== 'page-workspace') continue
    const pages = db
      .select({
        id: workspacePages.id,
        title: workspacePages.title,
        parentId: workspacePages.parentId,
        kind: workspacePages.kind,
        deletedAt: workspacePages.deletedAt,
      })
      .from(workspacePages)
      .where(eq(workspacePages.workspaceId, ws.id))
      .all()
      .map<OverviewPage>((p) => ({
        id: p.id,
        title: p.title,
        parentId: p.parentId,
        kind: p.kind,
        trashed: p.deletedAt !== null,
      }))
    pagesByWorkspace.set(ws.id, pages)
    if (pages.length === 0) {
      grantsByWorkspace.set(ws.id, [])
      continue
    }
    const grants = db
      .select()
      .from(pageShareGrants)
      .where(
        inArray(
          pageShareGrants.pageId,
          pages.map((p) => p.id),
        ),
      )
      .all()
      .map<OverviewGrant>((g) => ({
        id: `${g.pageId}:${g.principalId}`,
        pageId: g.pageId,
        scope: g.scope,
        principalId: g.principalId,
        principalKind: g.principalKind,
        // A row written before the role column existed resolves from its level, exactly as a fresh
        // write would (migration 515 backfills it, and a stale row still resolves the same way).
        role: (g.role ?? levelRole(g.level)) as BuiltinRole,
        effect: g.effect,
        expiresAtMs: g.expiresAt,
        pageTrashed: pages.find((p) => p.id === g.pageId)?.trashed === true,
      }))
    grantsByWorkspace.set(ws.id, grants)
  }

  const rows = buildOverview({
    workspaces: listed,
    pagesByWorkspace,
    grantsByWorkspace,
    principalId: input.principalId,
    nowMs,
    linkOnlyPageIds: input.linkOnlyPageIds,
  })

  const items = new Map<string, PageRole[]>()
  for (const ws of listed) {
    if (ws.kind !== 'page-workspace') continue
    if (ws.membership === 'suspended') {
      items.set(ws.id, [])
      continue
    }
    items.set(
      ws.id,
      pageRoles({
        pages: pagesByWorkspace.get(ws.id) ?? [],
        grants: grantsByWorkspace.get(ws.id) ?? [],
        workspaceRole: ws.role,
        principalId: input.principalId,
        nowMs,
        linkOnlyPageIds: input.linkOnlyPageIds,
      }),
    )
  }

  return { rows, workspaces: listed, items, pages: pagesByWorkspace }
}

/** The role a pre-515 row implies, through the same mapping a fresh write uses. */
function levelRole(level: string): BuiltinRole {
  if (level === 'full') return 'admin'
  if (level === 'edit') return 'editor'
  if (level === 'comment') return 'commenter'
  return 'viewer'
}

/**
 * An admin's read of a person's overview, written before the view is returned (PRM-1075 rule 4).
 * The record holds who, whom and when, and no item names (PRM-1076 rule 1).
 */
export function recordOverviewRead(
  input: { workspaceId: string; adminId: string; memberId: string; at?: string },
  opts: Opts = {},
): { adminId: string; memberId: string; at: string } {
  const db = opts.db ?? getDb()
  const at = input.at ?? new Date(opts.nowMs ?? Date.now()).toISOString()
  db.insert(workspaceAuditLog)
    .values({
      workspaceId: input.workspaceId,
      actor: input.adminId,
      action: OVERVIEW_AUDIT_ACTIONS.readByAdmin,
      target: input.memberId,
      oldValue: null,
      newValue: { adminId: input.adminId, memberId: input.memberId },
      at,
    })
    .run()
  return { adminId: input.adminId, memberId: input.memberId, at }
}

/** The person's own export line (PRM-1073 rule 5): one line, in their own activity. */
export function recordOverviewExport(
  input: { workspaceId: string; memberId: string; rows: number; at?: string },
  opts: Opts = {},
): void {
  const db = opts.db ?? getDb()
  const at = input.at ?? new Date(opts.nowMs ?? Date.now()).toISOString()
  db.insert(workspaceAuditLog)
    .values({
      workspaceId: input.workspaceId,
      actor: input.memberId,
      action: OVERVIEW_AUDIT_ACTIONS.exported,
      target: input.memberId,
      oldValue: null,
      newValue: { rows: input.rows },
      at,
    })
    .run()
}

/** The read records of one workspace, newest first. */
export function listOverviewReads(
  input: { workspaceId: string; limit?: number },
  opts: Opts = {},
): { adminId: string; memberId: string; at: string }[] {
  const db = opts.db ?? getDb()
  const limit = Math.max(1, Math.min(500, input.limit ?? 100))
  return db
    .select({
      adminId: workspaceAuditLog.actor,
      memberId: workspaceAuditLog.target,
      at: workspaceAuditLog.at,
    })
    .from(workspaceAuditLog)
    .where(
      and(
        eq(workspaceAuditLog.workspaceId, input.workspaceId),
        eq(workspaceAuditLog.action, OVERVIEW_AUDIT_ACTIONS.readByAdmin),
      ),
    )
    .all()
    .sort((a, b) => (a.at < b.at ? 1 : -1))
    .slice(0, limit)
}
