/**
 * POST /api/usage/warnings/dismiss — remember a banner dismissal for this
 * member, threshold and cycle (LMT-002 rule 3). A higher threshold firing
 * later still shows, because a bigger number is new information.
 */
import { z } from 'zod'
import { dismissWarning } from '@learning-hub/db/repos/plan-lifecycle'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const bodySchema = z.object({
  limitKey: z.string().min(1),
  share: z.number().gt(0).lte(1),
  cycle: z.string().min(1),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  if (body.share >= 1) {
    throw new ApiError(400, 'the at-limit state is not dismissible; only approach warnings are')
  }
  dismissWarning(body)
  return Response.json({ ok: true })
})
