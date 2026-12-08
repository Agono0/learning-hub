/**
 * /api/workspaces/plan-requests (spec 15.36, PLC-001 and PLC-003).
 *
 * GET  ?workspaceId=   the requests the caller may see: owners and billing managers see all, anyone else
 *                      sees their own (PLC-003 rule 4). Owner-only for now: a member cannot read this list
 *                      yet, and the follow-up is a GET scoped to their own rows, not a wider capability.
 * POST { workspaceId, limitKey, reason, planTo }   ask the owner for a bigger plan. A second ask for the same
 *                      limit updates the open one (PLC-001 rule 4). Any ACTIVE MEMBER may ask (PLC-001
 *                      rule 1): the ask commits nothing, and the person who hits a limit is almost never
 *                      the billing manager. Membership is the repo's check (`activeMember`); the capability
 *                      below bounds an API key, never a session (`requireKeyHolds` returns untouched for a
 *                      session), so the member path is open without a capability and a key still holds
 *                      `billing.manage`.
 *
 * Identity is the verified session: the asking member is `principal.actorId`, never a body field. A session
 * pinned to another workspace is refused, and a caller who is not an active member gets 400.
 */
import { z } from 'zod'
import * as planRequestsRepo from '@learning-hub/db/repos/plan-requests'
import { memberAskNotice } from '@learning-hub/core/billing/plan-requests'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['billing.manage', 'billing.view'],
} as const

const idPart = z.string().trim().min(1).max(200)
const noStore = { 'cache-control': 'no-store' }

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const { workspaceId } = readQuery(req, z.object({ workspaceId: idPart }))
  requirePrincipal(req, { workspaceId })
  requireKeyHolds(principal, 'billing.view')
  const requests = planRequestsRepo.listPlanRequests({ workspaceId, viewerId: principal.actorId })
  // PLC-002: the screen draws its decide controls only when this caller may decide, and the answer
  // is the repo's own check rather than a capability guessed on the client.
  const canDecide = planRequestsRepo.canDecide(workspaceId, principal.actorId)
  return Response.json({ ok: true, requests, canDecide }, { headers: noStore })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(
    req,
    z.object({
      workspaceId: idPart,
      limitKey: z.string().trim().min(1).max(100),
      reason: z.string().max(2000),
      planTo: z.string().trim().min(1).max(50),
    }),
  )
  // `allowMember` is what opens this to a member: without it `requirePrincipal` refuses any session that
  // is not the owner (`actor_not_owner`). PLC-001 rule 1 wants the ask open to every active member, and the
  // repo's `activeMember` is the check that bounds it.
  requirePrincipal(req, { workspaceId: body.workspaceId, allowMember: true })
  // Keys only: a key's owner may be an owner, so the key must hold the capability itself.
  requireKeyHolds(principal, 'billing.manage')
  const { request, created } = planRequestsRepo.askForPlanChange({
    workspaceId: body.workspaceId,
    memberId: principal.actorId,
    limitKey: body.limitKey,
    reason: body.reason,
    planTo: body.planTo,
  })
  return Response.json(
    { ok: true, request, notice: memberAskNotice() },
    { status: created ? 201 : 200, headers: noStore },
  )
})
