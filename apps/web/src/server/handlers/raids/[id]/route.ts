/**
 * GET /api/raids/:id — what the raid page shows before anyone joins (spec 21 SOC-1404).
 *
 * The payload has a member count and the party's own state, never a ranked list (the caller learns only whether they themselves are in): the rules build the
 * raid total from damage, and a list ordered by contribution is the ranking the spec rules out. A
 * stored state that fails validation is refused as stored, not repaired on the way out.
 */
import { getPartyRaid, getPartyRaidWorkspace } from '@learning-hub/db/repos/party-raids'
import { raidJoinRules, raidTargetPercent } from '@learning-hub/core/community'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  // The seat is checked in the workspace the raid lives in. Checking the caller's own workspace let a
  // member of one workspace read another's raid by id.
  const workspaceId = getPartyRaidWorkspace(id)
  if (workspaceId === null) throw new ApiError(404, 'No such raid')
  if (!principal.isOwner) requireWorkspaceMember(principal, workspaceId)
  const read = getPartyRaid(id)
  if (!read.ok) {
    if (read.error.code === 'not_found') throw new ApiError(404, 'No such raid')
    throw new ApiError(422, 'That raid cannot be read', undefined, read.error.code)
  }
  const rules = raidJoinRules(read.record)
  return Response.json({
    id,
    status: rules.status,
    limit: rules.limit,
    joined: rules.joined,
    placesLeft: rules.placesLeft,
    open: rules.open,
    // The caller's own membership, from the principal against the member ids. `joined` and `open` are
    // the party's facts and say nothing about the caller. Still no list of who: only a yes or no about
    // the person asking.
    youJoined: read.record.state.members.some((member) => member.id === principal.actorId),
    target: rules.target,
    total: rules.total,
    remaining: rules.remaining,
    percent: raidTargetPercent(read.record),
    endsAt: rules.endsAt,
  })
})
