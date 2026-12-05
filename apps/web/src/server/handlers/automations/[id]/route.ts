/** /api/automations/:id?workspaceId= : read, replace or delete one rule. */
import { z } from 'zod'
import { automationsRepo } from '@learning-hub/db'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireRuleWorkspace } from '../rule-guard'
import type { Principal } from '@learning-hub/core/auth/index'
import { l7Guard } from '../../l7-errors'

type Ctx = { params: Promise<{ id: string }> }
const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })
const patchSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  rule: z.unknown(),
})

/** A rule of another workspace is reported as missing, not as forbidden (PAPI-005 rule 6).
 *
 * The workspace comparison alone proves the rule belongs to the workspace the caller named.
 * Membership is what proves the caller may act there at all, so it is checked first: without it a
 * signed-in principal from any workspace could name another workspace and read, rewrite or delete
 * its rules.
 */
function owned(principal: Principal, id: string, workspaceId: string) {
  requireRuleWorkspace(principal, workspaceId)
  const rule = automationsRepo.getRule(id)
  if (!rule || rule.workspaceId !== workspaceId) throw new ApiError(404, 'Rule not found')
  return rule
}

export const GET = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req)
  const { id } = await ctx.params
  const { workspaceId } = readQuery(req, querySchema)
  return Response.json({ rule: owned(principal, id, workspaceId) })
})

export const PATCH = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req)
  const { id } = await ctx.params
  const body = await readJson(req, patchSchema)
  owned(principal, id, body.workspaceId)
  return Response.json({ rule: l7Guard(() => automationsRepo.updateRule(id, body.rule)) })
})

export const DELETE = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req)
  const { id } = await ctx.params
  const { workspaceId } = readQuery(req, querySchema)
  owned(principal, id, workspaceId)
  automationsRepo.deleteRule(id)
  return Response.json({ deleted: true })
})
