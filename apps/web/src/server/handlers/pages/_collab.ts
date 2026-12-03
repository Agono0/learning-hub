/**
 * Helpers shared by the collaboration handlers (spec 04 PGS-310 to PGS-325): comments, threads,
 * permissions, link access, access requests, guests and suggestions. Not a route (no HTTP method
 * exports), so the hub registry walker ignores it.
 *
 * The app is local-first and single user, so the actor is the local user id. A refusal carries the
 * core message catalog id, so a server refusal and a client check read the same text.
 */
import { getStoredPage, listPageGrants, principalLookup } from '@learning-hub/db'
import {
  MAX_ANCESTOR_DEPTH,
  effectiveRole,
  type EffectiveRole,
  type PageGrant,
} from '@learning-hub/core/access'
import { SHARE_LEVELS } from '@learning-hub/core/pages/share-levels'
import type { BuiltinRole } from '@learning-hub/core/workspace/capabilities'
import { ApiError } from '@/lib/api'
import { pageAction, pageScope, requirePageAccess } from './route'

export { pageAction, pageScope, requirePageAccess }

/** Route context for `[id]` handlers (Next passes params as a Promise). */
export type IdContext = { params: Promise<{ id: string }> }

/*
 * LH-AUTH: `LOCAL_ACTOR_ID` used to live here and was the actor for every collaboration write.
 * It is gone: every one of those writes now records the verified principal, because a member's
 * comment, block edit, reaction or bookmark stored as 'local' is a false record of who did it.
 */

/** The `:id` of a route; page and thread ids are opaque strings, so only emptiness is invalid. */
export async function routeId(ctx: IdContext): Promise<string> {
  const id = (await ctx.params).id
  if (!id) throw new ApiError(400, 'Invalid id')
  return id
}

/**
 * The page, read inside its workspace so another workspace's page answers 404 rather than
 * leaking its existence. Call it inside {@link pageAction} so a missing page maps to 404.
 */
export function scopedPage(pageId: string, workspaceId: string) {
  return getStoredPage(pageId, workspaceId)
}

/** Throw the catalog refusal as a 403 carrying its message id. */
export function refuse(key: string): never {
  throw new ApiError(403, 'Permission denied', { messageId: key })
}

/** A request the current state refuses, such as a second open access request. */
export function conflict(key: string, status = 409): never {
  throw new ApiError(status, 'Conflict', { messageId: key })
}

export function notFound(what: string): never {
  throw new ApiError(404, `${what} not found`)
}

/** Opaque ids for rows this build creates; the tables accept any text. */
export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** A share level is a workspace role with a different name; the dialog and the server agree on it. */
const ROLE_FOR_LEVEL = new Map<string, BuiltinRole>(
  SHARE_LEVELS.map((level) => [level.level, level.role]),
)

/**
 * What one actor may do on one page: the FIRST implementation of this question in the repo.
 *
 * Three routes needed it (copying out of a page, asking about a result set, and anything else that
 * has to know whether the caller is a view-only guest) and none existed, so it lives here beside
 * {@link pageScope} rather than being re-invented per route. The rule itself is not here: this
 * function only assembles the evidence — the page's ancestors, the direct grants on each of them,
 * and the actor's workspace role — and hands it to `effectiveRole` in core, which stays the one
 * place the precedence order lives.
 *
 * The workspace role is the install owner for a page workspace, and null for everyone else: a page
 * workspace has no member rows, so anyone who is not the owner reaches a page through a grant or
 * not at all.
 *
 * Returns the core error string `ancestor_depth_exceeded` rather than a role when the parent chain
 * is deeper than the limit, so a caller can answer a 409 instead of pretending the actor has none.
 */
export function pageRoleFor(
  pageId: string,
  workspaceId: string,
  actorId: string,
): EffectiveRole | 'ancestor_depth_exceeded' {
  const chain: { id: string; trashed: boolean }[] = []
  let cursor: string | null = pageId
  while (cursor !== null && chain.length <= MAX_ANCESTOR_DEPTH) {
    // Read inside the workspace, so another workspace's page answers 404 rather than a role.
    const { page } = getStoredPage(cursor, workspaceId)
    chain.push({ id: page.id, trashed: page.deletedAt !== null })
    cursor = page.parentId ?? null
  }
  if (chain.length > MAX_ANCESTOR_DEPTH) return 'ancestor_depth_exceeded'

  const grants: PageGrant[] = []
  for (const link of chain) {
    for (const row of listPageGrants(link.id)) {
      if (row.principalId !== actorId) continue
      grants.push({
        id: `${link.id}:${row.principalId}`,
        // A row is one person on one page. On the page itself it is a page grant; on an ancestor it
        // is a tree grant, which is how the same row reaches the pages below it.
        scope: link.id === pageId ? 'page' : 'tree',
        pageId: link.id,
        principalKind: 'user',
        principalId: row.principalId,
        role: ROLE_FOR_LEVEL.get(row.level) ?? 'viewer',
        effect: 'allow',
        expiresAtMs: null,
        pageTrashed: link.trashed,
      })
    }
  }

  const workspaceRole: BuiltinRole | null = principalLookup().actorOwnsOrBelongs(
    actorId,
    workspaceId,
  )
    ? 'owner'
    : null

  return effectiveRole({
    principalId: actorId,
    groupIds: [],
    workspaceRole,
    pageId,
    ancestorIds: chain.slice(1).map((link) => link.id),
    grants,
    nowMs: Date.now(),
  })
}
