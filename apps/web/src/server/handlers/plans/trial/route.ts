/**
 * POST /api/plans/trial — start a trial (ENT-005, spec 15.2).
 *
 * Starting is a server decision with an audit record (rule 5): the grants
 * this writes carry the author and the reason. A second trial is refused by
 * default; a support override needs its reason in the body (rule 4). The
 * response carries the end date so it is visible from day one (rule 2).
 */
import { z } from 'zod'
import { startTrial } from '@learning-hub/db/repos/plans-usage'
import { trialLengthSeconds } from '@learning-hub/core/plans'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const bodySchema = z.object({
  requestedBy: z.string().trim().min(1).max(200).default('local'),
  supportOverride: z
    .object({
      author: z.string().trim().min(1).max(200),
      reason: z.string().trim().min(1).max(2000),
    })
    .optional(),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  const now = new Date().toISOString()
  const result = startTrial({
    now,
    requestedBy: body.requestedBy,
    supportOverride: body.supportOverride,
  })
  if (!result.ok || !result.grants || result.grants.length === 0) {
    throw new ApiError(409, result.reason ?? 'trial refused')
  }
  return Response.json({
    ok: true,
    expiresAt: result.grants[0]!.expiresAt,
    lengthSeconds: trialLengthSeconds(),
    features: result.grants.map((grant) => grant.key),
  })
})
