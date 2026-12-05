/** GET /api/automations/:id/runs?workspaceId=&limit= : recent runs with their step logs. */
import { z } from 'zod'
import * as automationsRepo from '@learning-hub/db/repos/automations'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  limit: z.coerce.number().int().min(1).max(200).default(50),
})

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  const { workspaceId, limit } = readQuery(req, querySchema)
  const rule = automationsRepo.getRule(id)
  if (!rule || rule.workspaceId !== workspaceId) throw new ApiError(404, 'Rule not found')
  return Response.json({ runs: automationsRepo.listRuns(id, limit) })
})
