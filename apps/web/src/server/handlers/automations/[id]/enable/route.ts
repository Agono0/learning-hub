/**
 * POST /api/automations/:id/enable : a person turns a rule on or off. Turning on clears any
 * system pause, because they looked at it and chose to (AUE-005 rule 10).
 *
 * Turning on is where the plan's count cap lands (ACL-001): the enabled rules are counted live, and
 * the (cap+1)th is refused with 409, the count and the cap, and `filter: 'enabled'` so the screen can
 * say "turn one off". Turning off is never refused, existing enabled rules keep running after a
 * downgrade, and creating a rule is not gated here (`createRule` keeps its own storage guard,
 * `rule_limit`, which is a different refusal with a different code). A plan whose limit table has no
 * readable cap refuses the enable with `limit_unreadable`, never reads as unlimited.
 */
import { z } from 'zod'
import {
  AUTOMATIONS_ENABLED_LIMIT_KEY,
  decideEnableForPlan,
  enableCapFromLimit,
} from '@learning-hub/core/plans/automation-limit'
import { resolveWorkspaceEntitlements } from '@learning-hub/db/repos/plans-usage'
import * as automationsRepo from '@learning-hub/db/repos/automations'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { requireRuleWorkspace } from '../../rule-guard'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'automation.write',
} as const

const schema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  enabled: z.boolean(),
})

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'automation.write')
  const { id } = await ctx.params
  const body = await readJson(req, schema)
  const cur = automationsRepo.getRule(id)
  // The comparison below proves the rule belongs to the workspace the body names. Membership is
  // what proves the caller may act there, and nothing else in this handler asks.
  requireRuleWorkspace(principal, body.workspaceId)
  if (!cur || cur.workspaceId !== body.workspaceId) throw new ApiError(404, 'Rule not found')
  if (body.enabled) {
    const read = enableCapFromLimit(
      resolveWorkspaceEntitlements(new Date().toISOString(), { workspaceId: body.workspaceId }).set
        .limits[AUTOMATIONS_ENABLED_LIMIT_KEY],
    )
    const decision = decideEnableForPlan(automationsRepo.listRules(body.workspaceId), id, read)
    if (!decision.allowed) {
      throw new ApiError(
        409,
        decision.message,
        decision.code === 'automation_limit'
          ? {
              code: decision.code,
              count: decision.count,
              cap: decision.cap,
              filter: decision.filter,
            }
          : { code: decision.code, filter: decision.filter },
      )
    }
  }
  return Response.json({ rule: automationsRepo.setEnabled(id, body.enabled) })
})
