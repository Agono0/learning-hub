/**
 * GET /api/raids/:id/result — the event's result (spec 21 SOC-1406).
 *
 * The payload carries the group total, the goal, whether it was met, how many joined and the bonus
 * that applied. It has no member array and no per-member figure, so a client cannot render a ranking
 * from it even if it wanted to. An event that has not ended answers 404 with `not_ended`, which the
 * page shows as "still running" rather than as a failure.
 */
import { getEventResult } from '@learning-hub/db/repos/party-raids'
import { withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { allowMember: true })
  // A member reads with a seat in the workspace they joined; the owner already has one everywhere.
  if (!principal.isOwner) requireWorkspaceMember(principal, principal.workspaceId ?? '')
  const { id } = await ctx.params
  const stored = getEventResult(id)
  if (!stored) {
    return Response.json({ error: 'not_ended' }, { status: 404 })
  }
  return Response.json({
    id,
    total: stored.total,
    goal: stored.goal,
    met: stored.met,
    membersJoined: stored.membersJoined,
    bonusPercent: stored.bonusPercent,
    bonusScope: 'guild_score',
    computedAt: stored.computedAt,
  })
})
