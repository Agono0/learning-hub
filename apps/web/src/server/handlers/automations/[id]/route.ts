/** /api/automations/:id?workspaceId= : read, replace or delete one rule. */
import { z } from 'zod'
import * as automationsRepo from '@learning-hub/db/repos/automations'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { l7Guard } from '../../l7-errors'

type Ctx = { params: Promise<{ id: string }> }
const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })
const patchSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  rule: z.unknown(),
})

/** A rule of another workspace is reported as missing, not as forbidden (PAPI-005 rule 6). */
function owned(id: string, workspaceId: string) {
  const rule = automationsRepo.getRule(id)
  if (!rule || rule.workspaceId !== workspaceId) throw new ApiError(404, 'Rule not found')
  return rule
}

export const GET = withRoute(async (req: Request, ctx: Ctx) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  const { workspaceId } = readQuery(req, querySchema)
  return Response.json({ rule: owned(id, workspaceId) })
})

export const PATCH = withRoute(async (req: Request, ctx: Ctx) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  const body = await readJson(req, patchSchema)
  owned(id, body.workspaceId)
  return Response.json({ rule: l7Guard(() => automationsRepo.updateRule(id, body.rule)) })
})

export const DELETE = withRoute(async (req: Request, ctx: Ctx) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  const { workspaceId } = readQuery(req, querySchema)
  owned(id, workspaceId)
  automationsRepo.deleteRule(id)
  return Response.json({ deleted: true })
})
