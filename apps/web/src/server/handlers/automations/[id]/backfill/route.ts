/**
 * /api/automations/:id/backfill : when a rule meets history (ARH-001).
 *
 * GET answers the enable screen's question - how many existing responses match, and what
 * the first send will say (the oldest match rendered by the ordinary planner, ARH-002) -
 * running and storing nothing. POST is the one deliberate act (rule 2): one run per
 * matching stored response under the rule's normal idempotency keys (rule 3), inside the
 * rule's own quota (rule 4: what does not fit is counted as `remaining`, never borrowed
 * from next period). Only form-submission rules have a history to meet (rule 5).
 *
 * Access (PRM-080, deny by default): a workspace member of the rule's workspace. POST
 * spends the rule's actions on real responses, so this is not a public surface.
 */
import { z } from 'zod'
import { canBackfill } from '@learning-hub/core/automations'
import { backfillRule, planRuleBackfill, toRule } from '@learning-hub/db/automation-engine'
import { createStoredExecutor } from '@learning-hub/db/automation-executors'
import { workspaceRunQuota } from '@learning-hub/db/repos/automation-quota'
import * as automationsRepo from '@learning-hub/db/repos/automations'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { withAccess } from '@/server/route-access'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import type { Principal } from '@learning-hub/core/auth/index'
import { requireRuleWorkspace } from '../../rule-guard'
import { l7Guard } from '../../../l7-errors'

export const access = { public: false, scope: 'workspace-member' } as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })
const postSchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

function loadRule(principal: Principal, id: string, workspaceId: string) {
  requireRuleWorkspace(principal, workspaceId)
  const cur = automationsRepo.getRule(id)
  if (!cur || cur.workspaceId !== workspaceId) throw new ApiError(404, 'Rule not found')
  return cur
}

export const GET = withRoute(withAccess(access, async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'automation.read')
  const { id } = await ctx.params
  const { workspaceId } = readQuery(req, querySchema)
  const cur = loadRule(principal, id, workspaceId)
  const rule = toRule(cur)
  if (!canBackfill(rule)) return Response.json({ eligible: false as const })
  const plan = l7Guard(() => planRuleBackfill(cur))
  return Response.json({
    eligible: true as const,
    matched: plan.matched,
    runnable: plan.runnable.length,
    duplicates: plan.duplicates,
    remaining: plan.remaining,
    sample: plan.sample ?? null,
  })
}))

export const POST = withRoute(withAccess(access, async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'automation.write')
  const { id } = await ctx.params
  const body = await readJson(req, postSchema)
  const cur = loadRule(principal, id, body.workspaceId)
  const rule = toRule(cur)
  if (!canBackfill(rule))
    throw new ApiError(422, 'Only a rule that fires on a form submission can backfill')
  const summary = await backfillRule(cur, {
    executor: createStoredExecutor(),
    runQuota: workspaceRunQuota,
  })
  return Response.json(summary)
}))
