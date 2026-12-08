/**
 * What all four pairing routes settle the same way: which workspace a pairing belongs to, and which
 * pairing the caller may touch.
 *
 * A pairing belongs to a workspace, so a scope with none cannot hold one. And only its two people may
 * act on it: anyone else gets the same 404 a missing row gets, because an id that is not yours and an
 * id that does not exist should look the same from outside.
 *
 * Not a route module: it declares no `access`, holds no gate and answers nothing on its own.
 */
import type { Principal } from '@learning-hub/core/auth/index'
import { membersOf } from '@learning-hub/core/focus/partner/lifecycle'
import { pairingById } from '@learning-hub/db/repos/focus-pairings'
import { ApiError } from '@/lib/api'
import { writeScope } from '@/server/write-scope'

/** The workspace a pairing lives in, from the caller's own seat. */
export function pairingScope(principal: Principal): { workspaceId: string } {
  const scope = writeScope(principal)
  if (scope.workspaceId === null) {
    throw new ApiError(
      400,
      'A pairing needs a workspace, and this install holds none',
      undefined,
      'workspace_required',
    )
  }
  return { workspaceId: scope.workspaceId }
}

/** The pairing, when the caller is one of its two people. */
export function pairingFor(id: string, principal: Principal, scope: { workspaceId: string }) {
  const row = pairingById(id, { scope })
  if (row === null || !membersOf(row).includes(principal.actorId)) {
    throw new ApiError(404, 'No such pairing', undefined, 'pairing_missing')
  }
  return row
}
