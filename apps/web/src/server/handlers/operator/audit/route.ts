/**
 * /api/operator/audit (spec 15.13 SUP-003 rule 4, spec 27.18 ENC-178).
 *
 * The console's own log, newest first: actor, target, action, reason, time, and whether the attempt
 * ran or was refused. There is no value column to expose and no content field, because a support
 * action never touches content (SUP-003 rule 7) - what an operator did is the whole record.
 *
 * Owner-only, and scoped to one workspace: the query refuses a request that names none, so the
 * install-wide listing this route used to produce is gone. Membership is still the wrong gate.
 */
import { z } from 'zod'
import { listOperatorActions, operatorActionCounts } from '@learning-hub/db/repos/operator-actions'
import { readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal, requireSeat } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

// The workspace is required, not optional. It was optional while this route listed every workspace
// at once, which meant the seat check below could only run when the caller happened to pass one - a
// guard with a hole in front of it. A request that names no workspace is refused here, before the
// seat check, rather than answered with every workspace's log.
const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  limit: z.coerce.number().int().min(1).max(200).optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const query = readQuery(req, querySchema)
  requireSeat(principal, query.workspaceId)
  const rows = listOperatorActions({ target: query.workspaceId, limit: query.limit })
  return Response.json(
    {
      rows,
      counts: operatorActionCounts({ target: query.workspaceId }),
    },
    { headers: { 'cache-control': 'no-store' } },
  )
})
