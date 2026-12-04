/**
 * /api/shared/plan/:token/accept — the named person accepts their invite (19.14, PLN-231).
 *
 * An invite grants nothing until this runs, and it runs only for the account whose handle the owner
 * invited: a signed-out reader is refused with `not-signed-in` (the screen shows a sign-in prompt)
 * and a different signed-in account with `wrong-account` (PLN-231 rule 5). A pending invite past its
 * expiry is refused as `not-pending` rather than accepted late (PLN-231 rule 3).
 */
import { z } from 'zod'
import { acceptInvite, effectiveState } from '@learning-hub/core/share/plan-invite'
import { hashShareToken } from '@learning-hub/core/share/plan-share'
import { findPlanShareByTokenHash, listPlanInvites, savePlanInvite } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { errorJson } from '@/server/handlers/errors'
import { inviteView, refusalResponse } from '../../../study-plan/shares/_shared'

type TokenContext = { params: Promise<{ token: string }> }

const acceptSchema = z.object({ inviteId: z.string().min(1).max(120) }).strict()

/** POST /api/shared/plan/:token/accept */
export const POST = withRoute(async (req: Request, ctx: TokenContext) => {
  const { actorId } = requirePrincipal(req)
  const { token } = await ctx.params
  const body = await readJson(req, acceptSchema)
  const now = Date.now()
  const share = findPlanShareByTokenHash(hashShareToken(token))
  if (!share) return errorJson({ error: 'not-found', code: 'not-found' }, 404)
  const result = acceptInvite(share, listPlanInvites([share.id]), body.inviteId, actorId, now)
  if (!result.ok) return refusalResponse(result.refusal)
  savePlanInvite(result.invite)
  return Response.json({
    invite: inviteView(result.invite, effectiveState(result.invite, now)),
    mode: result.invite.modeOverride ?? share.scope.mode,
  })
})
