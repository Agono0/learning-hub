/**
 * Helpers shared by the collaboration handlers (spec 04 PGS-310 to PGS-325): comments, threads,
 * permissions, link access, access requests, guests and suggestions. Not a route (no HTTP method
 * exports), so the hub registry walker ignores it.
 *
 * The app is local-first and single user, so the actor is the local user id. A refusal carries the
 * core message catalog id, so a server refusal and a client check read the same text.
 */
import { getStoredPage } from '@learning-hub/db/repos/pages'
import { ApiError } from '@/lib/api'
import { pageAction, pageScope, pageUnavailable, requirePageAccess } from './route'

export { pageAction, pageScope, pageUnavailable, requirePageAccess }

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

/**
 * A request the current state refuses, such as a second open access request. The params are the
 * numbers the refusal's sentence names, so the screen that shows it never hardcodes them.
 */
export function conflict(
  key: string,
  status = 409,
  params?: Readonly<Record<string, string | number>>,
): never {
  throw new ApiError(status, 'Conflict', params ? { messageId: key, params } : { messageId: key })
}

export function notFound(what: string): never {
  throw new ApiError(404, `${what} not found`)
}

/** Opaque ids for rows this build creates; the tables accept any text. */
export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}
