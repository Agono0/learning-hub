/**
 * POST /api/raids/:id/leave — gives the place back (spec 21 SOC-1404).
 *
 * Only the caller's own place: the member id is the principal's, so leaving on someone's behalf is not
 * an operation this route has.
 *
 * A member leaves the raid they are seated for, the same way the read is scoped (#2832): the seat is
 * checked in the workspace the raid lives in, and `content.edit` still decides whether the seat may
 * write to it.
 */
import { getPartyRaidWorkspace, leavePartyRaid } from '@learning-hub/db/repos/party-raids'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { allowMember: true, capability: 'content.edit' })
  const { id } = await ctx.params
  const workspaceId = getPartyRaidWorkspace(id)
  if (workspaceId === null) throw new ApiError(404, 'No such raid')
  if (!principal.isOwner) requireWorkspaceMember(principal, workspaceId)
  const left = leavePartyRaid(id, principal.actorId)
  if (!left.ok) {
    if (left.error.code === 'not_found') throw new ApiError(404, 'No such raid')
    throw new ApiError(409, 'That leave was refused', undefined, left.error.code)
  }
  return Response.json({ id, left: true })
})
