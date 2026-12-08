/** /api/automations/:id?workspaceId= : read, replace or delete one rule. */
import { z } from 'zod'
import * as automationsRepo from '@learning-hub/db/repos/automations'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import type { Principal } from '@learning-hub/core/auth/index'
import { requireRuleWorkspace } from '../rule-guard'
import { l7Guard } from '../../l7-errors'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['automation.read', 'automation.write'],
} as const

type Ctx = { params: Promise<{ id: string }> }
const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })
const patchSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  rule: z.unknown(),
})

/** A rule of another workspace is reported as missing, not as forbidden (PAPI-005 rule 6). */
function owned(principal: Principal, id: string, workspaceId: string) {
  // The rule's workspace matching the one named is not the same as the caller belonging to it.
  requireRuleWorkspace(principal, workspaceId)
  const rule = automationsRepo.getRule(id)
  if (!rule || rule.workspaceId !== workspaceId) throw new ApiError(404, 'Rule not found')
  return rule
}

export const GET = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'automation.read')
  const { id } = await ctx.params
  const { workspaceId } = readQuery(req, querySchema)
  return Response.json({ rule: owned(principal, id, workspaceId) })
})

export const PATCH = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'automation.write')
  const { id } = await ctx.params
  const body = await readJson(req, patchSchema)
  owned(principal, id, body.workspaceId)
  return Response.json({ rule: l7Guard(() => automationsRepo.updateRule(id, body.rule)) })
})

export const DELETE = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'automation.write')
  const { id } = await ctx.params
  const { workspaceId } = readQuery(req, querySchema)
  owned(principal, id, workspaceId)
  automationsRepo.deleteRule(id)
  return Response.json({ deleted: true })
})
