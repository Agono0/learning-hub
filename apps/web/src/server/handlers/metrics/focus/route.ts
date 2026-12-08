/**
 * Focus metrics (AMB-902).
 *
 * GET /api/metrics/focus?range=7|30|90&tzOffset=N&firstDayOfWeek=1-7 —
 * today/week/month totals, a per-day series for the FocusChart, the best
 * hours bands (rule 4), and the comparison with the previous period
 * (rule 5). All rules run in core focus/stats; this handler only parses
 * the window and hands stored records over.
 */
import { z } from 'zod'
import { listSessionRecords } from '@learning-hub/db/repos/sessions'
import {
  bestHours,
  compareWithPrevious,
  perDaySeries,
  periodTotals,
} from '@learning-hub/core/focus/stats'
import { dayKey } from '@learning-hub/core/streaks'
import { readQuery, tzOffsetFromQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const querySchema = z.object({
  range: z.coerce
    .number()
    .int()
    .refine((n) => n === 7 || n === 30 || n === 90)
    .optional(),
  firstDayOfWeek: z.coerce.number().int().min(1).max(7).optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const q = readQuery(req, querySchema)
  const tz = tzOffsetFromQuery(req)
  const todayKey = dayKey(new Date(), tz)
  const firstDayOfWeek = q.firstDayOfWeek ?? 1
  const days = q.range ?? 7
  // The caller's records only (#5493): a total or a series that added another workspace's study
  // time would be a number about somebody else's work.
  const records = listSessionRecords(writeScope(principal).workspaceId)
  return Response.json({
    range: days,
    todayKey,
    totals: periodTotals(records, { todayKey, firstDayOfWeek }),
    series: perDaySeries(records, { todayKey, firstDayOfWeek, days }),
    bestHours: bestHours(records, { todayKey, firstDayOfWeek }),
    comparison: compareWithPrevious(records, { todayKey, firstDayOfWeek, periodDays: days }),
  })
})
