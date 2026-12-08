/**
 * GET /api/automations/:id/upcoming?workspaceId= : the next ten fires of a date watcher
 * rule with the form's zone, so a quiet rule can be checked before the day comes (ADT-002).
 */
import { z } from 'zod'
import { upcomingForRule } from '@learning-hub/db/automation-engine'
import * as automationsRepo from '@learning-hub/db/repos/automations'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireRuleWorkspace } from '../../rule-guard'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const query = z.object({ workspaceId: z.string().trim().min(1).max(200) })

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const { id } = await ctx.params
  const { workspaceId } = query.parse({
    workspaceId: new URL(req.url).searchParams.get('workspaceId'),
  })
  const row = automationsRepo.getRule(id)
  requireRuleWorkspace(principal, workspaceId)
  if (!row || row.workspaceId !== workspaceId) throw new ApiError(404, 'Rule not found')
  return Response.json(upcomingForRule(row))
})
