/**
 * /api/study-plan/shares/:shareId/invites/:inviteId — revoke one invite (19.14, PLN-231 rule 4).
 *
 * The others are returned as they were: revoking one recipient is not withdrawing the share, and the
 * owner can see that the rest are untouched.
 */
import { revokeInvite } from '@learning-hub/core/share/plan-invite'
import { getPlanShare, listPlanInvites, savePlanInvite } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { errorJson } from '@/server/handlers/errors'
import { inviteView, refusalResponse } from '@/server/handlers/study-plan/shares/_shared'

type InviteContext = { params: Promise<{ shareId: string; inviteId: string }> }

/** DELETE /api/study-plan/shares/:shareId/invites/:inviteId */
export const DELETE = withRoute(async (req: Request, ctx: InviteContext) => {
  const { actorId } = requirePrincipal(req)
  const { shareId, inviteId } = await ctx.params
  const share = getPlanShare(shareId)
  if (!share) return errorJson({ error: 'not-found', code: 'not-found' }, 404)
  const result = revokeInvite(share, listPlanInvites([shareId]), inviteId, actorId)
  if (!result.ok) return refusalResponse(result.refusal)
  savePlanInvite(result.invite)
  return Response.json({
    invite: inviteView(result.invite, result.invite.state),
    invites: result.invites.map((i) => inviteView(i, i.state)),
  })
})
