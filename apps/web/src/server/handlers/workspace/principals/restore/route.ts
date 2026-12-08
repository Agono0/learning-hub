/**
 * POST /api/workspace/principals/restore — restore a suspended principal
 * (spec 11 PRM-108 rule 6). A deleted account is not restored this way: it is
 * invited again, which reuses its id.
 */
import { z } from 'zod'
import { restorePrincipal } from '@learning-hub/db/repos/principals'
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
  return Response.json(restorePrincipal({ ...body, actorId: principal.actorId }))
})
