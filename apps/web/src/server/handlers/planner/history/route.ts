/**
 * /api/planner/history?pageSize=N&beforeSeq=N: what changed the plan, newest first (spec 19.9 PLN-186).
 *
 * Per learner only: the history is never shown to a teacher, a group or a league, and this route is
 * a workspace-member route with no sharing path. Read only. Paging is by sequence number, so a new entry never
 * shifts a page the learner is already reading.
 */
import { z } from 'zod'
import { historyFromRows } from '@learning-hub/core/planner/rebalance-blocks'
import { planHistoryPage } from '@learning-hub/core/planner/history'
import { listPlanHistory } from '@learning-hub/db/repos/plan-history'
import { requirePrincipal } from '@/lib/auth'
import { readQuery, withRoute } from '@/lib/api'
import { withAccess } from '@/server/route-access'

const querySchema = z.object({
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  beforeSeq: z.coerce.number().int().min(1).optional(),
})

/** GET /api/planner/history */
export const access = { public: false, scope: 'workspace-member' } as const

export const GET = withRoute(withAccess(access, async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const q = readQuery(req, querySchema)
  const page = planHistoryPage(historyFromRows(listPlanHistory()), q.pageSize, q.beforeSeq ?? null)
  return Response.json({ ok: true, ...page })
}))

/** Access declaration (PRM-080): a workspace route, denied by default. */

