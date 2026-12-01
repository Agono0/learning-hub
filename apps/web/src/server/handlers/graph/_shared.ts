/**
 * Helpers for the graph handlers (spec 05.22, 05.47). Not a route (no HTTP
 * method exports), so the hub registry walker ignores it.
 *
 * The workspace comes from the server-side page scope and the owner from the
 * local actor constant, never from the request body.
 */
import { ApiError } from '@/lib/api'
import { LOCAL_ACTOR_ID, pageScope } from '../pages/_collab'

export { pageScope }

/** The actor every graph preset row belongs to in this local-first build. */
export const GRAPH_ACTOR_ID = LOCAL_ACTOR_ID

export interface ProblemError {
  problem?: string
  code?: string
}

/** Maps a repo/core problem to the right HTTP status; rethrows anything else. */
export function mapProblem(err: unknown): never {
  const problem = (err as ProblemError | null)?.problem ?? (err as ProblemError | null)?.code
  switch (problem) {
    case 'not-found':
    case 'unknown-focus':
      throw new ApiError(404, 'Not found')
    case 'forbidden':
      throw new ApiError(403, 'Permission denied')
    case 'name-taken':
    case 'preset-cap':
      throw new ApiError(409, (err as Error).message)
    case 'bad-name':
    case 'bad-filter':
    case 'bad-groups':
    case 'bad-depth':
    case 'bad-direction':
    case 'invalid-depth':
    case 'invalid-direction':
      throw new ApiError(400, (err as Error).message)
    default:
      throw err
  }
}
