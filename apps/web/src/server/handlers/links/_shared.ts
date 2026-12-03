/**
 * Helpers for the link analytics handlers (spec 05 KNW-160, KNW-161, KNW-310, KNW-362). Not a route.
 * The workspace comes from the query string and is checked against the principal; the owner is
 * never read from a request body.
 */
import { ApiError } from '@/lib/api'
import { pageScope } from '../pages/_collab'

export { pageScope }

/** Maps a repo/core problem to an HTTP status; rethrows anything else. */
export function mapLinkProblem(err: unknown): never {
  const problem = (err as { problem?: string } | null)?.problem
  switch (problem) {
    case 'not-found':
    case 'unknown-focus':
      throw new ApiError(404, 'Not found')
    case 'bad-depth':
    case 'bad-direction':
    case 'bad-scope':
      throw new ApiError(400, (err as Error).message)
    default:
      throw err
  }
}

export function guard<T>(fn: () => T): T {
  try {
    return fn()
  } catch (err) {
    return mapLinkProblem(err)
  }
}

/** A page id query parameter: opaque, only emptiness and length are invalid. */
export function pageIdParam(req: Request, name = 'pageId'): string {
  const id = new URL(req.url).searchParams.get(name)
  if (!id || id.length > 64) throw new ApiError(400, `${name} is required`)
  return id
}
