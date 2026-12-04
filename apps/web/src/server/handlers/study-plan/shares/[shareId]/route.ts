/**
 * /api/study-plan/shares/:shareId — change what a share shows, or withdraw it (19.14).
 *
 * PATCH   → re-scope: countdown or full plan, and which of the exam date, the day targets and the
 *           copy button go with it. Each real mode switch is recorded with its time (PLN-235 rule 8),
 *           and a withdrawn share cannot be brought back this way (PLN-234 rule 6).
 * DELETE  → withdraw. The row stays, with its token hash, so the link is dead for good (PLN-234
 *           rules 1 and 6), and every invite on it is voided in the same step (PLN-231 rule 4).
 *           Withdrawing again changes nothing and keeps the first time.
 */
import { z } from 'zod'
import { rescopeShare, withdrawShare } from '@learning-hub/core/share/plan-share'
import { revokeInvitesForShares } from '@learning-hub/core/share/plan-invite'
import { listPlanInvites, listPlanShares, savePlanInvite, savePlanShare } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { inviteView, refusalResponse, shareView } from '@/server/handlers/study-plan/shares/_shared'

type ShareContext = { params: Promise<{ shareId: string }> }

const rescopeSchema = z
  .object({
    mode: z.enum(['countdown', 'plan']).optional(),
    includeExamDate: z.boolean().optional(),
    includeTargets: z.boolean().optional(),
    allowCopy: z.boolean().optional(),
  })
  .strict()

/** PATCH /api/study-plan/shares/:shareId */
export const PATCH = withRoute(async (req: Request, ctx: ShareContext) => {
  const { actorId } = requirePrincipal(req)
  const { shareId } = await ctx.params
  const body = await readJson(req, rescopeSchema)
  const result = rescopeShare(listPlanShares({}), shareId, actorId, body, Date.now())
  if (!result.ok) return refusalResponse(result.refusal)
  savePlanShare(result.share)
  return Response.json({ share: shareView(result.share), changed: result.changed })
})

/** DELETE /api/study-plan/shares/:shareId */
export const DELETE = withRoute(async (req: Request, ctx: ShareContext) => {
  const { actorId } = requirePrincipal(req)
  const { shareId } = await ctx.params
  const result = withdrawShare(listPlanShares({}), shareId, actorId, Date.now())
  if (!result.ok) return refusalResponse(result.refusal)
  savePlanShare(result.share)

  const before = listPlanInvites([shareId])
  const voided = revokeInvitesForShares(before, new Set([shareId]))
  const revoked = voided.filter((i, idx) => i.state !== before[idx]?.state)
  for (const invite of revoked) savePlanInvite(invite)
  return Response.json({
    share: shareView(result.share),
    changed: result.changed,
    invites: voided.map((i) => inviteView(i, i.state)),
  })
})
