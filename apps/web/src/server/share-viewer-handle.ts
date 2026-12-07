/**
 * The handle a share reader is signed in with, for the share a token names (PLN-231 rule 5, #2832).
 *
 * A share link is addressed by handle: an invite names one, and a group share is resolved against
 * its roster by the reader's own handle. Until acceptance created a member, this install had one
 * handle and a member session had to read as a signed-out viewer (#3478), so a person who accepted
 * an invite could never open the plan it handed them.
 *
 * The owner still answers with the install's own handle. Anyone else answers with the handle of
 * their seat in the workspace that owns the share, and with null when they hold no seat there: a
 * handle from another workspace is not this share's handle, and answering with one would open a
 * share that was never addressed to them.
 */
import { planShareOwnerForToken } from '@learning-hub/db/repos/plan-shares'
import { memberHandleIn, memberWorkspaces } from '@learning-hub/db/repos/workspace-admin'
import { ownerHandleIfOwner, resolvePrincipal } from '@/lib/auth'

export function viewerHandle(req: Request, token: string): string | null {
  const resolved = resolvePrincipal(req)
  if (!resolved.ok) return null
  const principal = resolved.principal
  if (principal.isOwner) return ownerHandleIfOwner(principal)
  const ownerId = planShareOwnerForToken(token)
  if (!ownerId) return null
  const seat = memberWorkspaces(ownerId)[0]
  if (!seat) return null
  return memberHandleIn(seat.workspaceId, principal.actorId)
}
