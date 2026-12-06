/**
 * The caller's seat, reported the way an id-addressed route reports it.
 *
 * A caller from another workspace gets the same 404 a missing endpoint gets, so the answer never
 * confirms that the endpoint exists. A listing route is different and uses `requireSeat` directly:
 * a workspace id is not a secret, and "not found" for a workspace the caller can see in their own
 * switcher would be a lie.
 */
import { ApiError } from '@/lib/api'
import { requireSeat } from '@/lib/auth'
import type { Principal } from '@learning-hub/core/auth/index'

export function requireEndpointWorkspace(principal: Principal, workspaceId: string): void {
  try {
    requireSeat(principal, workspaceId)
  } catch {
    throw new ApiError(404, 'Endpoint not found')
  }
}
