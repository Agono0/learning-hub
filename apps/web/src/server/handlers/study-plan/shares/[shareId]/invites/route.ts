/**
 * /api/study-plan/shares/:shareId/invites — the named recipients of an invite-only share (19.14, PLN-231).
 *
 * GET   → every invite on the share, with the state a reader acts on: a pending invite past its
 *         expiry reads as expired, even before anything writes that (PLN-231 rule 3).
 * POST  → invite one handle. The handle is stored exactly as typed, which is what the owner sees
 *         later (PLN-237 rule 4); the invite grants nothing until that person accepts (PLN-231 rule 1).
 *         `confirmedResolvedName` is the owner saying they saw the name the handle resolved to.
 */
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { createInvite, effectiveState } from '@learning-hub/core/share/plan-invite'
import { getPlanShare, insertPlanInvite, listPlanInvites } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { errorJson } from '@/server/handlers/errors'
import { inviteView, refusalResponse } from '@/server/handlers/study-plan/shares/_shared'

type ShareContext = { params: Promise<{ shareId: string }> }

const inviteSchema = z
  .object({
    handle: z.string().trim().min(1).max(120),
    confirmedResolvedName: z.boolean().default(false),
  })
  .strict()

/** GET /api/study-plan/shares/:shareId/invites */
export const GET = withRoute(async (req: Request, ctx: ShareContext) => {
  requirePrincipal(req)
  const { shareId } = await ctx.params
  if (!getPlanShare(shareId)) return errorJson({ error: 'not-found', code: 'not-found' }, 404)
  const now = Date.now()
  return Response.json({
    invites: listPlanInvites([shareId]).map((i) => inviteView(i, effectiveState(i, now))),
  })
})

/** POST /api/study-plan/shares/:shareId/invites — 201 with the invite. */
export const POST = withRoute(async (req: Request, ctx: ShareContext) => {
  const { actorId } = requirePrincipal(req)
  const { shareId } = await ctx.params
  const body = await readJson(req, inviteSchema)
  const share = getPlanShare(shareId)
  if (!share) return errorJson({ error: 'not-found', code: 'not-found' }, 404)
  const now = Date.now()
  const result = createInvite(share, listPlanInvites([shareId]), {
    id: randomUUID(),
    actorId,
    handle: body.handle,
    confirmedResolvedName: body.confirmedResolvedName,
    now,
  })
  if (!result.ok) return refusalResponse(result.refusal)
  insertPlanInvite(result.invite)
  return Response.json(
    { invite: inviteView(result.invite, effectiveState(result.invite, now)) },
    { status: 201 },
  )
})
