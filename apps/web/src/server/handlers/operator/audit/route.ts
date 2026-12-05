/**
 * /api/operator/audit (spec 15.13 SUP-003 rule 4, spec 27.18 ENC-178).
 *
 * The console's own log, newest first: actor, target, action, reason, time, and whether the attempt
 * ran or was refused. There is no value column to expose and no content field, because a support
 * action never touches content (SUP-003 rule 7) - what an operator did is the whole record.
 *
 * Owner-only: the log names every workspace the install has been asked to help, so membership is
 * the wrong gate.
 */
import { z } from 'zod'
import { listOperatorActions, operatorActionCounts } from '@learning-hub/db'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireSeat } from '@/lib/auth'

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const query = readQuery(req, querySchema)
  requireSeat(principal, query.workspaceId)
  const rows = listOperatorActions({ target: query.workspaceId, limit: query.limit })
  return Response.json(
    {
      rows,
      counts: query.workspaceId ? operatorActionCounts({ target: query.workspaceId }) : null,
    },
    { headers: { 'cache-control': 'no-store' } },
  )
})
