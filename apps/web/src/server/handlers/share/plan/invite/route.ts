/**
 * /api/share/plan/invite — one named person's invitation to an invite-only share (PLN-231).
 *
 * POST creates an invite for a handle the owner typed, and only after the owner confirmed the name
 * that handle resolved to: nothing is granted by a half-typed address. DELETE revokes exactly one
 * invite and leaves the share and the other invites alone.
 */
import { z } from 'zod'
import { jsonError, readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { createPlanInvite, revokePlanInvite } from '@learning-hub/db/repos/plan-shares'

export const access = { public: false, scope: 'actor', capability: 'sharing.publish' } as const

const createSchema = z.object({
  shareId: z.string().min(1).max(120),
  handle: z.string().trim().min(1).max(200),
  /** PLN-231 rule 2: the owner has seen the resolved name and confirmed it. */
  confirmedResolvedName: z.literal(true),
})

const revokeSchema = z.object({ inviteId: z.string().min(1).max(120) })

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'sharing.publish')
  const body = await readJson(req, createSchema)
  const result = createPlanInvite({
    shareId: body.shareId,
    actorId: principal.actorId,
    handle: body.handle,
    confirmedResolvedName: body.confirmedResolvedName,
  })
  if (!result.ok) {
    const status = result.refusal === 'not-found' ? 404 : result.refusal === 'not-owner' ? 403 : 409
    return jsonError(status, 'That invite could not be created', undefined, result.refusal)
  }
  return Response.json(
    {
      id: result.invite.id,
      handle: result.invite.recipientHandle,
      state: result.invite.state,
      expiresAt: result.invite.expiresAt,
    },
    { status: 201 },
  )
})

export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'sharing.publish')
  const { inviteId } = await readJson(req, revokeSchema)
  const result = revokePlanInvite({ inviteId, actorId: principal.actorId })
  if (!result.ok) {
    const status = result.refusal === 'not-found' ? 404 : 403
    return jsonError(status, 'That invite could not be revoked', undefined, result.refusal)
  }
  return Response.json({ ok: true, state: result.invite.state })
})
