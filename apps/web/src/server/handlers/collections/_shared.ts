/**
 * Helpers for the collections handlers (spec 05 KNW-520, KNW-521). Not a route. The workspace comes
 * from the query string and is checked against the principal; the owner is the session actor and
 * is never read from a request body.
 */
import { PageCollectionError } from '@learning-hub/db'
import { ApiError } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../pages/_collab'

export function collectionScope(req: Request): { workspaceId: string; ownerId: string } {
  const workspaceId = pageScope(req)
  const principal = requirePrincipal(req, { workspaceId })
  return { workspaceId, ownerId: principal.actorId }
}

export function guard<T>(fn: () => T): T {
  try {
    return fn()
  } catch (err) {
    if (err instanceof PageCollectionError) {
      const status =
        err.problem === 'not-found' || err.problem === 'page-not-found'
          ? 404
          : err.problem === 'name-taken' || err.problem === 'full'
            ? 409
            : 400
      // Both places: clients in this app read `detail.code` (32 files do), and ApiError also
      // documents a top-level `code`. Emitting both keeps the house convention working.
      throw new ApiError(status, err.message, { code: err.problem }, err.problem)
    }
    throw err
  }
}

export type IdContext = { params: Promise<{ id: string }> }

export async function collectionId(ctx: IdContext): Promise<string> {
  const id = (await ctx.params).id
  if (!id || id.length > 64) throw new ApiError(400, 'Invalid id')
  return id
}
