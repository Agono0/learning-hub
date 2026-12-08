/**
 * POST /api/workspace/principals/suspend — suspend a principal (spec 11
 * PRM-108 rule 3). All access is denied, grants stay, so a restore returns
 * the same access.
 */
import { z } from 'zod'
import { suspendPrincipal } from '@learning-hub/db/repos/principals'
import { readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'settings.workspace' } as const

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  memberId: z.string().trim().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'settings.workspace')
  const body = await readJson(req, bodySchema)
  return Response.json(suspendPrincipal({ ...body, actorId: principal.actorId }))
})
