/**
 * POST /api/workspaces/plan-requests/approve { workspaceId, requestId, note? } (spec 15.36, PLC-002).
 *
 * The decider is the verified session's member (`principal.actorId`), who must hold billing.manage.
 * Approving records the decision and hands off to the ordinary plan-change flow; it never changes the plan
 * here. A decline needs a one-line note for the member.
 */
import { z } from 'zod'
import * as planRequestsRepo from '@learning-hub/db/repos/plan-requests'
import { readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'billing.manage' } as const

const idPart = z.string().trim().min(1).max(200)

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(
    req,
    z.object({ workspaceId: idPart, requestId: idPart, note: z.string().max(2000).optional() }),
  )
  requirePrincipal(req, { workspaceId: body.workspaceId })
  requireKeyHolds(principal, 'billing.manage')
  const request = planRequestsRepo.decidePlanRequest({
    workspaceId: body.workspaceId,
    requestId: body.requestId,
    deciderId: principal.actorId,
    outcome: 'approve',
    note: body.note,
  })
  return Response.json({ ok: true, request }, { headers: { 'cache-control': 'no-store' } })
})
