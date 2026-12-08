/**
 * /api/share/plan/group?groupId= — the plans a group holds (spec 19.14, PLN-233).
 *
 * A member of the group sees the list; anyone else gets the same refusal as a link that does not
 * resolve, so the answer says nothing about whether the group has plans. Membership is read from the
 * roster on every request, so a member who was removed or who left sees nothing on their next load
 * without anything being revoked (rule 5).
 */
import { jsonError, withRoute } from '@/lib/api'
import { requireKeyHolds, requireOwnerHandle, requirePrincipal } from '@/lib/auth'
import { groupPlanShares } from '@learning-hub/db/repos/plan-shares'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const url = new URL(req.url)
  const raw = url.searchParams.get('groupId')
  const guildId = raw === null ? Number.NaN : Number(raw)
  if (!Number.isInteger(guildId) || guildId <= 0) {
    return jsonError(400, 'A group id is required', undefined, 'bad_group_id')
  }
  const result = groupPlanShares({ guildId, handle: requireOwnerHandle(principal) })
  if (!result.ok) {
    return jsonError(404, 'There is nothing here', undefined, 'not_group_member')
  }
  return Response.json({
    shares: result.shares.map((share) => ({
      id: share.id,
      planId: Number(share.planId),
      mode: share.scope.mode,
      createdAt: share.createdAt,
      includeExamDate: share.scope.includeExamDate,
      includeTargets: share.scope.includeTargets,
      ownerId: share.ownerId,
    })),
  })
})
