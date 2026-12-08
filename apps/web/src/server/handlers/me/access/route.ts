/**
 * The caller's current access (spec 11 PRM-102).
 *
 * GET /api/me/access?workspaceId=&pageId=
 *
 * PRM-102 says a role change reaches the affected principal within 60 seconds, including on a tab
 * that is already open. That makes this route the one place the client asks, and therefore the one
 * place the cache has to be right:
 *
 * - the member row and the workspace's access revision are read on every request, and both are part
 *   of the cache check. A role write, a removal or a suspension moves one of them, so a remembered
 *   answer stops being usable rather than merely being old (rules 1 and 2);
 * - what is cached is the answer, not the decision: the role for the workspace scope, and the level
 *   the person actually gets for a page, with the direct grant, the link row and the workspace role
 *   already combined. A page answer is therefore one map lookup on the hot path;
 * - a caller with no member row in the workspace is refused here (403 `not_a_member`) and never
 *   served from a cache entry. That is rule 4's "signed out on the next request": the row is gone,
 *   so nothing resolves, and no cache window can extend their reach.
 *
 * The cache is process-local on purpose. Its entries are answers that expire within a minute and
 * that a revision bump can invalidate, so a second instance keeping its own copy costs one extra
 * row read and changes nothing about correctness. A shared store would be a second source of truth
 * for a fact the database already owns.
 *
 * The workspace is always named by the caller, and a page is asked about from inside one. Pages live
 * in their own workspaces (`page_workspaces`), which carry no member rows; what a person may do with
 * a page is their role in the workspace they are working from, widened by that page's own grant and
 * link rows. So the two parameters mean different things and both are needed for a page answer.
 */
import { z } from 'zod'
import { getOwnerActorId } from '@learning-hub/db/repos/owner-auth'
import { getPageGrant, getPagePermissionSettings } from '@learning-hub/db/repos/page-permissions'
import { pageExists } from '@learning-hub/db/repos/pages'
import { readWorkspaceAccessRevision } from '@learning-hub/db/repos/workspace-access'
import { listCustomRoles, memberRowForActor } from '@learning-hub/db/repos/workspace-admin'
import {
  readAccessCache,
  writeAccessCache,
  type AccessCacheEntry,
  type AccessCacheKey,
} from '@learning-hub/core/permissions/cache'
import { effectiveLevelForPerson } from '@learning-hub/core/pages/link-access'
import { levelForRole, widerLevel, type ShareLevel } from '@learning-hub/core/pages/share-levels'
import { BUILTIN_ROLES, type BuiltinRole } from '@learning-hub/core/workspace/capabilities'
import {
  BUILTIN_ROLE_CAPABILITIES,
  principalStateAccess,
  type PrincipalState,
} from '@learning-hub/core/workspace'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

/**
 * One cache for the process, keyed by workspace, principal and page. Nothing here is a secret: an
 * entry is a role name plus the two numbers that decide whether it may still be used.
 */
const accessCache = new Map<string, AccessCacheEntry>()

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  /** The role the client last saw, so a downgrade can be named. */
  since: z.string().trim().max(50).optional(),
  pageId: z.string().trim().min(1).max(200).optional(),
})

/** The base role behind a member row: a built-in name, or the base of the custom role it names. */
function baseRoleOf(workspaceId: string, role: string): BuiltinRole {
  if ((BUILTIN_ROLES as readonly string[]).includes(role)) return role as BuiltinRole
  const custom = listCustomRoles(workspaceId).find((entry) => entry.id === role)
  return (custom?.baseRole as BuiltinRole | undefined) ?? 'viewer'
}

export interface AccessAnswer {
  scope: 'workspace' | 'page'
  workspaceId: string
  pageId: string | null
  /** The workspace role, always present: it is what the workspace scope answers with. */
  role: string
  /** The level the person actually gets, for a page. Null for the workspace scope. */
  level: ShareLevel | null
  revision: number
  source: 'cache' | 'read'
  /** When the remembered answer stops being usable, or null for a fresh read. */
  cachedUntil: number | null
  /** The principal's state (PRM-108): a suspended principal keeps its role and loses read and write. */
  state: PrincipalState
  canRead: boolean
  canWrite: boolean
  /** True when the local draft must be kept but no longer saved (PRM-102 rule 5). */
  readOnly: boolean
  /** Set when the role differs from the one the client says it last saw. */
  downgradedFrom?: string
}

/**
 * What the principal's state and role let them do (PRM-102 rule 5, PRM-108): read and write for the
 * client, and the previous role when this answer is a downgrade. The state is read from the member row
 * on every request; it is never part of the cached answer.
 */
function stateAccess(
  workspaceId: string,
  role: string,
  state: PrincipalState,
  previousRole?: string,
) {
  const access = principalStateAccess(state)
  const capabilities: readonly string[] =
    BUILTIN_ROLE_CAPABILITIES[baseRoleOf(workspaceId, role) as never] ?? []
  const canWrite = access.canRead && capabilities.includes('content.edit')
  return {
    state,
    canRead: access.canRead,
    canWrite,
    readOnly: access.canRead && !canWrite,
    ...(previousRole && previousRole !== role ? { downgradedFrom: previousRole } : {}),
  }
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const query = readQuery(req, querySchema)

  const { workspaceId, pageId } = query
  requireWorkspaceMember(principal, workspaceId)

  const revision = readWorkspaceAccessRevision(workspaceId)
  if (revision === null)
    throw new ApiError(404, 'No such workspace', undefined, 'workspace_not_found')

  // A named page has to exist, in any workspace: the grant and link rows are per page, and a page
  // that is gone answers no role at all rather than the workspace one.
  if (pageId && !pageExists(pageId)) {
    throw new ApiError(404, 'No such page', undefined, 'page_not_found')
  }

  // The caller's seat. The install owner is seated in every live workspace without a member row,
  // and their role is the widest one there is.
  const owner = getOwnerActorId()
  const member = memberRowForActor(workspaceId, principal.actorId)
  if (!member && principal.actorId !== owner) {
    throw new ApiError(403, 'Not a member of this workspace', undefined, 'not_a_member')
  }
  const role = member ? member.role : 'owner'
  const roleLevel = levelForRole(member ? baseRoleOf(workspaceId, member.role) : 'owner')
  // A row written before `updated_at` existed is zero, and zero is a stable key: it misses only
  // when a write moves it. The revision is the second half of the same check.
  const memberUpdatedAt = member ? member.updatedAt : 0

  // The structured key, not the rendered string: the cache module renders it, and handing it a
  // string would key every request to the same slot.
  const key: AccessCacheKey = {
    workspaceId,
    principalId: principal.actorId,
    pageId: pageId ?? null,
  }
  const now = Date.now()
  const current = { now, memberUpdatedAt, revision }
  const cached = readAccessCache(accessCache, key, current)

  /**
   * The page level: the workspace role is the floor for a member, a direct grant can widen it, and
   * the link row can widen it again up to comment (PGS-322). This is the expensive half - three
   * reads - which is exactly why the answer is what gets cached.
   */
  const pageLevel = (): ShareLevel => {
    if (!pageId) return roleLevel
    const grant = getPageGrant({ pageId, principalId: principal.actorId })
    const settings = getPagePermissionSettings(pageId)
    const fromGrant = grant ? widerLevel(roleLevel, grant.level) : roleLevel
    const withLink = effectiveLevelForPerson({
      link: {
        state: settings.linkState,
        level: settings.linkLevel,
        address: settings.linkAddress ?? '',
      },
      direct: fromGrant,
      isWorkspaceMember: true,
    })
    return withLink ?? fromGrant
  }

  let answer: string
  let source: AccessAnswer['source']
  let cachedUntil: number | null
  if (cached) {
    // A page answers with a level, the workspace scope with the role. The entry holds whichever
    // the scope answers with, so a hit costs no grant, link or settings read.
    answer = cached.role
    source = 'cache'
    cachedUntil = cached.expiresAt
  } else {
    answer = pageId ? pageLevel() : role
    const stored = writeAccessCache(accessCache, key, {
      role: answer,
      memberUpdatedAt,
      revision,
      readAt: now,
    })
    source = 'read'
    cachedUntil = stored.expiresAt
  }

  const body: AccessAnswer = {
    scope: pageId ? 'page' : 'workspace',
    workspaceId,
    pageId: pageId ?? null,
    role,
    level: pageId ? (answer as ShareLevel) : null,
    revision,
    source,
    cachedUntil,
    ...stateAccess(
      workspaceId,
      role,
      member ? (member.state as PrincipalState) : 'active',
      query.since,
    ),
  }
  return Response.json(body)
})
