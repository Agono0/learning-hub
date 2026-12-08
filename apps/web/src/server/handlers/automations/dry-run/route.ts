/**
 * POST /api/automations/dry-run : plan a draft rule against a sample trigger and say what
 * WOULD happen, running nothing and storing nothing (AUE-009). Reports whether the rule
 * would run, the rendered actions, and the condition paths and template placeholders that
 * resolved to nothing so the author can fix them.
 */
import { z } from 'zod'
import { dryRun, type AutomationRule } from '@learning-hub/core/automations'
import * as automationsRepo from '@learning-hub/db/repos/automations'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { l7Guard } from '../../l7-errors'

export const access = { public: false, scope: 'actor', capability: 'automation.write' } as const

const schema = z.object({
  rule: z.unknown(),
  sample: z.object({
    sourceId: z.string().min(1).max(200).default('sample'),
    data: z.record(z.string(), z.unknown()),
  }),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'automation.write' })
  const body = await readJson(req, schema)
  const draft = l7Guard(() => automationsRepo.checkDraft(body.rule))
  const now = Date.now()
  const rule: AutomationRule = {
    id: 'dry-run',
    workspaceId: 'dry-run',
    ownerId: 'dry-run',
    enabled: true,
    createdAt: now,
    updatedAt: now,
    ...draft,
  }
  return Response.json(dryRun(rule, body.sample, now))
})
