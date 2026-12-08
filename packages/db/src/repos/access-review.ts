/**
 * The access review read model (spec 11.104, PRM-1080 to PRM-1089).
 *
 * The review module (`packages/core/src/permissions/review.ts`) decides everything: who is listed,
 * what a decision means, who stays, what a close applies. This file only turns storage into the
 * shapes that module asks for, and adds no table and no column: members come from
 * `workspace_members`, the pages and their grants from `workspace_pages` + `page_share_grants`, and
 * the workspace's name and state from `workspaces` (the tenant of record) with `page_workspaces`
 * as the fallback name.
 *
 * Three reads worth knowing about:
 *
 * - `manageableCount` is not a number this file invents. It is `pageRoles` - the same resolver the
 *   overview and every item's own access check use - filtered to the items whose role can manage, so
 *   a review cannot tell a person they can change something the page would refuse them.
 * - `audienceCount` counts the principals an item's own grants reach: an allow grant on the page, or
 *   a tree grant on one of its ancestors. A member reaches a page through their role and is not
 *   counted per item, because that number would be the member count repeated on every row.
 * - A guest is a principal holding an allow grant in this workspace with no active member row. They
 *   are listed rather than hidden (PRM-1084 rule 5), with the principal id where a name would go -
 *   the same thing the grants panel prints for that row, because no name is stored for a person who
 *   is not a member.
 *
 * What this file cannot answer: a person's own answer to the review. Nothing stores one - the module
 * takes answers as input and this tree has no table for them - so the caller passes an empty list and
 * every row reads as "has not answered", which is the module's `silent` state.
 */
import { and, eq, inArray, isNull } from 'drizzle-orm'
import {
  pageRoles,
  type OverviewGrant,
  type OverviewPage,
} from '@learning-hub/core/access/overview'
import type { ReviewAudience, ReviewMember } from '@learning-hub/core/permissions/review'
import { isBuiltinRole, type BuiltinRole } from '@learning-hub/core/workspace'
import { getDb, type LearningHubDB } from '../client'
import {
  pageShareGrants,
  pageWorkspaces,
  workspaceMembers,
  workspacePages,
  workspaceRoles,
  workspaces,
} from '../schema'

type Opts = { db?: LearningHubDB; nowMs?: number }

/** Everything the module needs to build a review, and nothing it decides. */
export interface ReviewSnapshot {
  workspaceName: string
  /** True when the workspace is not active: a review cannot start, and a close applies nothing. */
  workspaceArchived: boolean
  /** The folder's title when the review is scoped to one, so the scope line can name it. */
  folderTitle: string | null
  members: ReviewMember[]
  audiences: ReviewAudience[]
}

/** The role a pre-515 grant row implies, through the same mapping a fresh write uses. */
function levelRole(level: string): BuiltinRole {
  if (level === 'full') return 'admin'
  if (level === 'edit') return 'editor'
  if (level === 'comment') return 'commenter'
  return 'viewer'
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
 * How many items one person can change, counted the way an item counts it.
 *
 * `pageRoles` is the resolver an item's access check runs, and `manageable` is its own answer to
 * "would this page let them edit", so the number cannot drift from the pages it counts.
 */
function manageableIn(input: {
  pages: readonly OverviewPage[]
  grants: readonly OverviewGrant[]
  workspaceRole: BuiltinRole | null
  principalId: string
  nowMs: number
}): number {
  return pageRoles(input).filter((row) => row.manageable).length
}

/**
 * One workspace's review inputs, or null when no workspace has this id.
 *
 * `folderId` narrows nothing here on purpose: every page and grant of the workspace is read, and the
 * module drops the audience rows outside the folder (`buildReview`), so a caller cannot widen a
 * folder review by asking for the whole workspace.
 */
export function readReviewSnapshot(
  input: { workspaceId: string; folderId?: string | null },
  opts: Opts = {},
): ReviewSnapshot | null {
  const db = opts.db ?? getDb()
  const nowMs = opts.nowMs ?? Date.now()

  const tenant = db
    .select({ name: workspaces.name, state: workspaces.state })
    .from(workspaces)
    .where(and(eq(workspaces.id, input.workspaceId), isNull(workspaces.deletedAt)))
    .get()
  const pageWorld = db
    .select({ name: pageWorkspaces.name })
    .from(pageWorkspaces)
    .where(and(eq(pageWorkspaces.id, input.workspaceId), isNull(pageWorkspaces.deletedAt)))
    .get()
  // Two worlds hold a workspace's name, and either one having the id means the workspace exists.
  // An id in neither is a 404 for the caller, not an empty review: an empty review would read as
  // "nobody has access here", which is a different and much more comfortable fact.
  if (!tenant && !pageWorld) return null

  const pages: OverviewPage[] = db
    .select({
      id: workspacePages.id,
      title: workspacePages.title,
      parentId: workspacePages.parentId,
      kind: workspacePages.kind,
      deletedAt: workspacePages.deletedAt,
    })
    .from(workspacePages)
    .where(eq(workspacePages.workspaceId, input.workspaceId))
    .all()
    .map((page) => ({
      id: page.id,
      title: page.title,
      parentId: page.parentId,
      kind: page.kind,
      trashed: page.deletedAt !== null,
    }))
  const livePages = pages.filter((page) => !page.trashed)

  const grants: OverviewGrant[] =
    livePages.length === 0
      ? []
      : db
          .select()
          .from(pageShareGrants)
          .where(
            inArray(
              pageShareGrants.pageId,
              livePages.map((page) => page.id),
            ),
          )
          .all()
          .map((grant) => ({
            id: `${grant.pageId}:${grant.principalId}`,
            pageId: grant.pageId,
            scope: grant.scope,
            principalId: grant.principalId,
            principalKind: grant.principalKind,
            // A row written before the role column existed resolves from its level, exactly as a
            // fresh write would.
            role: (grant.role ?? levelRole(grant.level)) as BuiltinRole,
            effect: grant.effect,
            expiresAtMs: grant.expiresAt,
            pageTrashed: false,
          }))

  const roleCache = new Map<string, BuiltinRole | null>()
  const memberRows = db
    .select({
      actorId: workspaceMembers.actorId,
      displayName: workspaceMembers.displayName,
      role: workspaceMembers.role,
    })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, input.workspaceId),
        isNull(workspaceMembers.removedAt),
        eq(workspaceMembers.state, 'active'),
      ),
    )
    .all()

  const memberIds = new Set<string>()
  const members: ReviewMember[] = []
  for (const row of memberRows) {
    // A member row with no actor has never signed in, so there is no principal to review.
    if (!row.actorId) continue
    memberIds.add(row.actorId)
    const role = builtinRoleOf(db, input.workspaceId, row.role, roleCache)
    members.push({
      actorId: row.actorId,
      displayName: row.displayName,
      role,
      isGuest: false,
      isOwner: row.role === 'owner',
      manageableCount: manageableIn({
        pages: livePages,
        grants,
        workspaceRole: role,
        principalId: row.actorId,
        nowMs,
      }),
    })
  }

  const live = (grant: OverviewGrant) => grant.expiresAtMs === null || grant.expiresAtMs > nowMs
  const guestIds = new Set<string>()
  for (const grant of grants) {
    if (grant.principalKind !== 'user' || grant.effect !== 'allow' || !live(grant)) continue
    if (memberIds.has(grant.principalId)) continue
    guestIds.add(grant.principalId)
  }
  for (const guestId of guestIds) {
    members.push({
      actorId: guestId,
      // No name is stored for a person who is not a member, so the id is what there is to print.
      displayName: guestId,
      role: null,
      isGuest: true,
      isOwner: false,
      manageableCount: manageableIn({
        pages: livePages,
        grants,
        workspaceRole: null,
        principalId: guestId,
        nowMs,
      }),
    })
  }

  const parentOf = new Map(livePages.map((page) => [page.id, page.parentId]))
  const ancestorsOf = (pageId: string): Set<string> => {
    const out = new Set<string>()
    let cursor = parentOf.get(pageId) ?? null
    // A page tree cannot be deeper than the resolver's own ancestor cap, and a malformed parent
    // chain must not loop here.
    while (cursor !== null && out.size < 64 && !out.has(cursor)) {
      out.add(cursor)
      cursor = parentOf.get(cursor) ?? null
    }
    return out
  }

  const audiences: ReviewAudience[] = livePages.map((page) => {
    const ancestors = ancestorsOf(page.id)
    const principals = new Set<string>()
    for (const grant of grants) {
      if (grant.effect !== 'allow' || !live(grant)) continue
      const reaches =
        grant.pageId === page.id || (grant.scope === 'tree' && ancestors.has(grant.pageId))
      if (reaches) principals.add(grant.principalId)
    }
    return {
      pageId: page.id,
      title: page.title,
      folderId: page.parentId,
      audienceCount: principals.size,
    }
  })

  const folderTitle = input.folderId
    ? (pages.find((page) => page.id === input.folderId)?.title ?? null)
    : null

  return {
    workspaceName: tenant?.name ?? pageWorld?.name ?? '',
    // The tenant of record is the only place a workspace is archived. A page world with no tenant
    // row is not archived by anything this file can see, and saying it was would refuse a review
    // that nothing refuses.
    workspaceArchived: tenant ? tenant.state !== 'active' : false,
    folderTitle,
    members,
    audiences,
  }
}
