/**
 * The seat check every raid route makes, in one place.
 *
 * A raid names the workspace it belongs to (`party_raids.workspace_id`,
 * `packages/db/src/schema/48-community-library-items-lane-l9-migration-15.ts:42`), so the seat that
 * counts is a seat in THAT workspace, never in the caller's own. Reading the row's workspace and
 * checking it is what makes knowing an id insufficient: before the two read routes did it, a member
 * of one workspace could read another's raid by id.
 *
 * A key is checked even when its owner is the install owner. `principal.isOwner` is true for an
 * owner-minted key as well as for an owner session (`packages/core/src/auth/principal.ts:222`), and
 * a key is pinned to one workspace, so skipping the check for the owner would let a key minted for
 * one workspace act on a raid in another. The owner's session keeps the bypass it had, so a raid in
 * a workspace that is no longer live still reads for the owner exactly as it did.
 */
import type { Principal } from '@learning-hub/core/auth/index'
import { getPartyRaidWorkspace } from '@learning-hub/db/repos/party-raids'
import { ApiError } from '@/lib/api'
import { requireWorkspaceMember } from '@/lib/auth'

/** The workspace the raid lives in, with the caller's seat in it checked. 404 when there is no raid. */
export function requireRaidSeat(principal: Principal, raidId: string): string {
  const workspaceId = getPartyRaidWorkspace(raidId)
  if (workspaceId === null) throw new ApiError(404, 'No such raid')
  if (!principal.isOwner || principal.via === 'api_key')
    requireWorkspaceMember(principal, workspaceId)
  return workspaceId
}
