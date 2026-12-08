/**
 * GET /api/me/handle-available?handle=&workspaceId= — the inline uniqueness
 * check the account screen runs as the person types (spec 11 PRM-101 rule 2).
 *
 * It answers one boolean and never the list of handles, so the check cannot be
 * used to enumerate who is in a workspace.
 */
import { z } from 'zod'
import { listPrincipals } from '@learning-hub/db/repos/principals'
import { memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import { normalizeHandle, validateHandle } from '@learning-hub/core/workspace'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireSeat } from '@/lib/auth'

export const access = { public: false, scope: 'workspace-member' } as const

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  handle: z.string().trim().min(1).max(64),
})

export const GET = withRoute(async (req: Request) => {
  // The account screen runs this check while a member types, so a member has to reach it.
  const principal = requirePrincipal(req, { allowMember: true })
  const query = readQuery(req, querySchema)
  // A seat in the workspace named. Without it a signed-in member could probe whether a handle is
  // taken in a workspace they do not belong to, which is the enumeration this route promises not
  // to allow.
  requireSeat(principal, query.workspaceId)
  const handle = normalizeHandle(query.handle)
  if (validateHandle(handle) !== null) {
    return Response.json({ available: false, reason: 'invalid' })
  }
  // The caller's own row is named by its member id, never by the account id the session carries,
  // so comparing the row to the actor answered "taken" for the handle the caller already holds.
  const selfMemberId = memberIdForActor(query.workspaceId, principal.actorId)
  const taken = listPrincipals(query.workspaceId, { includeRemoved: true }).some(
    (row) => row.handle === handle && row.id !== selfMemberId,
  )
  return Response.json({ available: !taken })
})
