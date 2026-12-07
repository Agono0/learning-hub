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

const querySchema = z.object({
  range: z.coerce
    .number()
    .int()
    .refine((n) => n === 7 || n === 30 || n === 90)
    .optional(),
  firstDayOfWeek: z.coerce.number().int().min(1).max(7).optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const q = readQuery(req, querySchema)
  const tz = tzOffsetFromQuery(req)
  const todayKey = dayKey(new Date(), tz)
  const firstDayOfWeek = q.firstDayOfWeek ?? 1
  const days = q.range ?? 7
  const records = listSessionRecords()
  return Response.json({
    range: days,
    todayKey,
    totals: periodTotals(records, { todayKey, firstDayOfWeek }),
    series: perDaySeries(records, { todayKey, firstDayOfWeek, days }),
    bestHours: bestHours(records, { todayKey, firstDayOfWeek }),
    comparison: compareWithPrevious(records, { todayKey, firstDayOfWeek, periodDays: days }),
  })
})
