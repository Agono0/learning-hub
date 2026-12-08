/**
 * Growth statistics (spec 05.23 KNW-373): monthly counts and weekly
 * rates from the link event log and the stored pages, exact numbers
 * only. `?format=csv` downloads the same table as CSV (rule 6).
 */
import { z } from 'zod'
import { growthCsv } from '@learning-hub/core/knowledge-graph/index'
import { backfillLinkEvents, storedGrowthStats } from '@learning-hub/db/repos/link-events'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const querySchema = z
  .object({
    workspaceId: z.string().optional(),
    format: z.enum(['json', 'csv']).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const query = readQuery(req, querySchema)
  backfillLinkEvents(workspaceId, principal.actorId)
  const points = storedGrowthStats(workspaceId)
  if (query.format === 'csv') {
    return new Response(growthCsv(points), {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': 'attachment; filename="graph-growth.csv"',
      },
    })
  }
  return Response.json({ points })
})
