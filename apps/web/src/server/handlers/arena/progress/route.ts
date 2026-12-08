/**
 * /api/arena/progress — local practice rank + activity heatmap.
 *
 * GET ?days=N (7-180, default 84) → the practice rank derived from the
 * append-only arena_runs rows, plus per-day run counts for the heatmap.
 * Practice progression only: personal, never compared against anyone, and
 * read-only (no coins, no SRS, no settlement involvement).
 */
import { z } from 'zod'
import { listArenaRunsForExport } from '@learning-hub/db/repos/arena'
import {
  buildArenaActivityHeatmap,
  paceStats,
  practiceRank,
} from '@learning-hub/core/arena/progression'
import { personalBests } from '@learning-hub/core/arena/share'
import { readQuery, tzOffsetFromQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { worldUserId } from '@/server/handlers/world/owner'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const querySchema = z.object({
  days: z.coerce.number().int().min(7).max(180).default(84),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const { days } = readQuery(req, querySchema)
  const tzOffset = tzOffsetFromQuery(req)
  // The rank, the heatmap and the pace are the caller's own runs (#7720).
  const runs = listArenaRunsForExport({ userId: worldUserId(principal), limit: 5000 })
  return Response.json({
    rank: practiceRank(runs),
    heatmap: buildArenaActivityHeatmap(runs, new Date(), days, tzOffset),
    pace: paceStats(runs),
    bests: personalBests(runs),
    scope: 'local-practice',
  })
})
