/**
 * Helpers shared by the collaboration handlers (spec 04 PGS-310 to PGS-325): comments, threads,
 * permissions, link access, access requests and guests. Not a route (no HTTP method exports), so
 * the hub registry walker ignores it.
 *
 * The app is local-first and single user, so the actor is the local user id. A refusal carries the
 * core message catalog id, so a server refusal and a client check read the same text.
 */
import { ApiError } from '@/lib/api'

/** Route context for `[id]` handlers (Next passes params as a Promise). */
export type IdContext = { params: Promise<{ id: string }> }

/** The local user, which is the actor for every collaboration write in this build. */
export const LOCAL_ACTOR_ID = 'local'

/** The `:id` of a route; page and thread ids are opaque strings, so only emptiness is invalid. */
export async function routeId(ctx: IdContext): Promise<string> {
  const id = (await ctx.params).id
  if (!id) throw new ApiError(400, 'Invalid id')
  return id
}

/** Throw the catalog refusal as a 403 carrying its message id. */
export function refuse(key: string): never {
  throw new ApiError(403, 'Permission denied', { messageId: key })
}

export function notFound(what: string): never {
  throw new ApiError(404, `${what} not found`)
}
