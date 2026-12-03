/**
 * The effective role a principal holds on one page, read from storage (spec 11 PRM-004, PRM-005,
 * PRM-006, PRM-084).
 *
 * `packages/core/src/access/effective-role.ts` is the decision and stays pure: no database handle,
 * no clock. This file is the only thing that turns rows into its input, so there is exactly one
 * reading of the grant table in the product and the resolver cannot drift from the storage it is
 * fed. Until now nothing called the resolver at all and a grant row decided nothing.
 *
 * The chain it builds, nearest first: the page's own grants, a tree grant on the page, a tree grant
 * on each ancestor, then the principal's workspace role. A deny at any of those scopes wins over an
 * allow at the same scope, which is what makes a deny row mean something.
 */
import { and, eq, inArray, isNull } from 'drizzle-orm'
import {
  effectiveRole,
  type EffectiveRole,
  type EffectiveRoleError,
  type PageGrant,
} from '@learning-hub/core/access/effective-role'
import { grantRoleForLevel } from '@learning-hub/core/access/grant-role'
import type { BuiltinRole } from '@learning-hub/core/workspace/capabilities'
import { getDb, type LearningHubDB } from '../index'
import { pageShareGrants, workspacePageAliases, workspacePages } from '../schema'
import { getOwnerActorId } from './owner-auth'
import { pageWorkspaceRoleFor } from './page-workspace-members'

export const MAX_ANCESTOR_DEPTH = 64

type Opts = { db?: LearningHubDB; now?: number }

/**
 * The ancestor ids of a page, nearest first, inside one workspace. A missing parent, a parent in
 * another workspace, a cycle or a chain deeper than the resolver's limit stops the walk, so the
 * resolver's own depth and cycle guards stay the authority on what that means.
 */
export function pageAncestorIds(
  pageId: string,
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): string[] {
  const db = opts.db ?? getDb()
  const ancestors: string[] = []
  const seen = new Set<string>([pageId])
  let current = pageRow(db, pageId, workspaceId)?.parentId ?? null
  while (current !== null && ancestors.length <= MAX_ANCESTOR_DEPTH) {
    if (seen.has(current)) break
    const row = pageRow(db, current, workspaceId)
    if (!row) break
    seen.add(current)
    ancestors.push(current)
    current = row.parentId
  }
  return ancestors
}

function pageRow(db: LearningHubDB, pageId: string, workspaceId: string) {
  return db
    .select({
      id: workspacePages.id,
      parentId: workspacePages.parentId,
      deletedAt: workspacePages.deletedAt,
    })
    .from(workspacePages)
    .where(and(eq(workspacePages.id, pageId), eq(workspacePages.workspaceId, workspaceId)))
    .get()
}

/** The grant rows that can bear on this page, as the resolver's own `PageGrant` shape. */
export function pageGrantsForAccess(
  input: { pageId: string; workspaceId: string; ancestorIds: readonly string[] },
  opts: { db?: LearningHubDB } = {},
): PageGrant[] {
  const db = opts.db ?? getDb()
  const ids = [input.pageId, ...input.ancestorIds]
  if (ids.length === 0) return []
  const rows = db.select().from(pageShareGrants).where(inArray(pageShareGrants.pageId, ids)).all()
  if (rows.length === 0) return []
  const trashed = new Map<string, boolean>()
  for (const row of db
    .select({ id: workspacePages.id, deletedAt: workspacePages.deletedAt })
    .from(workspacePages)
    .where(inArray(workspacePages.id, ids))
    .all()) {
    trashed.set(row.id, row.deletedAt !== null)
  }
  return rows.map((row) => ({
    id: `${row.pageId}:${row.principalId}`,
    scope: row.scope,
    pageId: row.pageId,
    principalKind: row.principalKind,
    principalId: row.principalId,
    // A row written before migration 504 has no role; its level says the same thing.
    role: row.role ?? grantRoleForLevel(row.level),
    effect: row.effect,
    expiresAtMs: row.expiresAt ?? null,
    pageTrashed: trashed.get(row.pageId) ?? false,
  }))
}

/**
 * The workspace role a principal starts from here: owner for the install owner of a live page
 * workspace, otherwise the role their membership row carries, otherwise null (no seat, no access).
 */
export function pageWorkspaceRole(
  input: { workspaceId: string; principalId: string },
  opts: { db?: LearningHubDB } = {},
): BuiltinRole | null {
  const db = opts.db ?? getDb()
  if (input.principalId !== '' && input.principalId === getOwnerActorId({ db })) return 'owner'
  return pageWorkspaceRoleFor(input, { db })
}

/**
 * The resolved role for one principal on one page. `role === null` means no access, and
 * `denied: true` means a deny row decided it - the caller answers both the same way (PRM-085: a
 * refusal never confirms that the target exists).
 */
export function pageAccessFor(
  input: {
    pageId: string
    workspaceId: string
    principalId: string
    /** Groups the principal belongs to. Empty until PRM-008 has a group table. */
    groupIds?: readonly string[]
    nowMs?: number
  },
  opts: Opts = {},
): EffectiveRole | EffectiveRoleError {
  const db = opts.db ?? getDb()
  const page = pageRow(db, input.pageId, input.workspaceId)
  if (!page) return { role: null, source: 'none', grantId: null, denied: false }
  const ancestorIds = pageAncestorIds(input.pageId, input.workspaceId, { db })
  // The install owner cannot be locked out of their own install by a row, whatever wrote it: a row
  // from before the write-time guard, a migrated row, or a path nobody has thought of yet.
  const owner = getOwnerActorId({ db })
  const grants = pageGrantsForAccess({ ...input, ancestorIds }, { db }).filter(
    (grant) => !(grant.effect === 'deny' && owner !== null && grant.principalId === owner),
  )
  return effectiveRole({
    principalId: input.principalId,
    groupIds: input.groupIds ?? [],
    workspaceRole: pageWorkspaceRole(
      { workspaceId: input.workspaceId, principalId: input.principalId },
      { db },
    ),
    pageId: input.pageId,
    ancestorIds,
    grants,
    nowMs: input.nowMs ?? opts.now ?? Date.now(),
  })
}

/**
 * What the pages ABOVE this one give a principal (PRM-084). This is the ceiling a grant written on
 * this page is judged against, and it is deliberately computed from ancestors only: the page's own
 * rows are the thing being decided, and letting them in would make every widening agree with itself.
 *
 * The workspace role is not part of the ceiling. A ceiling is something a parent page gave; a
 * workspace seat is not, and treating it as one would make every grant on a top-level page look
 * like a widening over the workspace role.
 */
export interface InheritedRole {
  role: BuiltinRole | null
  /** True when a deny row above this page names the principal. */
  denied: boolean
  /** The nearest page above that carries the deciding grant, for the dialog's parent link. */
  parentPageId: string | null
}

const NOTHING_INHERITED: InheritedRole = { role: null, denied: false, parentPageId: null }

export function inheritedRoleFor(
  input: {
    pageId: string
    workspaceId: string
    principalId: string
    groupIds?: readonly string[]
    nowMs?: number
  },
  opts: Opts = {},
): InheritedRole {
  const db = opts.db ?? getDb()
  const ancestors = pageAncestorIds(input.pageId, input.workspaceId, { db })
  if (ancestors.length === 0) return NOTHING_INHERITED
  const owner = getOwnerActorId({ db })
  const above = pageGrantsForAccess(
    { pageId: input.pageId, workspaceId: input.workspaceId, ancestorIds: ancestors },
    { db },
  ).filter(
    (grant) =>
      grant.scope === 'tree' &&
      ancestors.includes(grant.pageId) &&
      // The same rule the read path applies: a deny row naming the owner never counts.
      !(grant.effect === 'deny' && owner !== null && grant.principalId === owner),
  )
  if (above.length === 0) return NOTHING_INHERITED
  const resolved = effectiveRole({
    principalId: input.principalId,
    groupIds: input.groupIds ?? [],
    workspaceRole: null,
    pageId: input.pageId,
    ancestorIds: ancestors,
    grants: above,
    nowMs: input.nowMs ?? opts.now ?? Date.now(),
  })
  if (typeof resolved === 'string') return NOTHING_INHERITED
  return {
    role: resolved.role,
    denied: resolved.denied,
    parentPageId: above.find((grant) => grant.id === resolved.grantId)?.pageId ?? null,
  }
}

/**
 * The page id a request names, or null when this workspace has no such page. A page alias resolves
 * to the page it points at, so an old link is judged on the page it names. This is the light lookup
 * the access check needs; `getStoredPage` also exports a body and backlinks and is the wrong shape
 * for a guard.
 */
export function resolvePageId(
  id: string,
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): string | null {
  const db = opts.db ?? getDb()
  const direct = db
    .select({ id: workspacePages.id })
    .from(workspacePages)
    .where(and(eq(workspacePages.id, id), eq(workspacePages.workspaceId, workspaceId)))
    .get()
  if (direct) return direct.id
  const alias = db
    .select({ pageId: workspacePageAliases.pageId })
    .from(workspacePageAliases)
    .where(
      and(eq(workspacePageAliases.workspaceId, workspaceId), eq(workspacePageAliases.alias, id)),
    )
    .get()
  return alias?.pageId ?? null
}

/** The page's root ancestor, which is the page itself when it has no parent. */
export function pageRootId(
  pageId: string,
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): string {
  const ancestors = pageAncestorIds(pageId, workspaceId, opts)
  return ancestors.length === 0 ? pageId : ancestors[ancestors.length - 1]!
}

/** Unused rows of a trashed page still count for nothing; kept named so callers do not inline it. */
export function livePageOnly(
  pageId: string,
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
) {
  const db = opts.db ?? getDb()
  return db
    .select({ id: workspacePages.id })
    .from(workspacePages)
    .where(
      and(
        eq(workspacePages.id, pageId),
        eq(workspacePages.workspaceId, workspaceId),
        isNull(workspacePages.deletedAt),
      ),
    )
    .get()
}

/**
 * True when any grant row in this workspace can change what a page resolves to (PRM-004).
 *
 * With no row at all, `effectiveRole` has nothing to decide at the page or tree level, so every page
 * in the workspace resolves to the principal's workspace role. That is the reading
 * {@link readablePageIds} uses to answer a whole backlink list without asking the resolver once per
 * page, which on a personal vault is the only case there is.
 */
function workspaceHasPageGrants(
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): boolean {
  const db = opts.db ?? getDb()
  const row = db
    .select({ pageId: pageShareGrants.pageId })
    .from(pageShareGrants)
    .innerJoin(workspacePages, eq(workspacePages.id, pageShareGrants.pageId))
    .where(eq(workspacePages.workspaceId, workspaceId))
    .limit(1)
    .get()
  return row !== undefined
}

/**
 * The pages of `pageIds` this principal may open, decided by the same resolver every route uses
 * (PRM-037 rule 1). A backlink list is the one surface that hands a reader ids and titles of pages
 * they never asked for, so it asks this rather than trusting the workspace seat that got the reader
 * to the page it is about.
 *
 * The resolver reads several rows per page, and a backlink list can name hundreds, so a workspace
 * with no grant row is answered from one read: every page there resolves to the workspace role, so
 * the set is all of them or none of them. A deny row, a share row or an expiry puts the workspace on
 * the per-page path, and a page that is missing, trashed or denied is simply not in the result.
 */
export function readablePageIds(
  input: {
    workspaceId: string
    pageIds: readonly string[]
    principalId: string
    /** Groups the principal belongs to, as the resolver takes them. Empty until PRM-008. */
    groupIds?: readonly string[]
    nowMs?: number
  },
  opts: Opts = {},
): Set<string> {
  const db = opts.db ?? getDb()
  const wanted = [...new Set(input.pageIds)]
  const readable = new Set<string>()
  if (wanted.length === 0) return readable
  if (!workspaceHasPageGrants(input.workspaceId, { db })) {
    const role = pageWorkspaceRole(
      { workspaceId: input.workspaceId, principalId: input.principalId },
      { db },
    )
    if (role !== null) for (const pageId of wanted) readable.add(pageId)
    return readable
  }
  for (const pageId of wanted) {
    const access = pageAccessFor(
      {
        pageId,
        workspaceId: input.workspaceId,
        principalId: input.principalId,
        groupIds: input.groupIds,
        nowMs: input.nowMs,
      },
      { db, now: opts.now },
    )
    // A resolver error is no access, never a guess (PRM-085: a refusal does not confirm a target).
    if (typeof access !== 'string' && access.role !== null) readable.add(pageId)
  }
  return readable
}
