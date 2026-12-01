/**
 * POST /api/automations/:id/enable : a person turns a rule on or off. Turning on clears any
 * system pause, because they looked at it and chose to (AUE-005 rule 10).
 */
import { z } from 'zod'
import { automationsRepo } from '@learning-hub/db'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const schema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  enabled: z.boolean(),
})

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  const body = await readJson(req, schema)
  const cur = automationsRepo.getRule(id)
  if (!cur || cur.workspaceId !== body.workspaceId) throw new ApiError(404, 'Rule not found')
  return Response.json({ rule: automationsRepo.setEnabled(id, body.enabled) })
})
