/**
 * GET /api/capture/usage?dayStart=<ISO> (spec 17.25, RLS-005): what the usage page and the limit
 * banner show. `dayStart` is the start of the caller's local day, so "items today" follows the
 * person's own midnight. Returns the usage, the limits (the same for every user) and the status
 * with the 80 percent warning level. Read only.
 */
import { z } from 'zod'
import * as captureUsageRepo from '@learning-hub/db/repos/capture-usage'
import { DEFAULT_CAPTURE_LIMITS, quotaStatus } from '@learning-hub/core/capture/quotas'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.read' } as const

const querySchema = z.object({ dayStart: z.string().datetime() })

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.read' })
  const q = readQuery(req, querySchema)
  const usage = captureUsageRepo.captureUsage(q.dayStart)
  return Response.json({
    usage,
    limits: DEFAULT_CAPTURE_LIMITS,
    status: quotaStatus(usage, DEFAULT_CAPTURE_LIMITS),
  })
})
