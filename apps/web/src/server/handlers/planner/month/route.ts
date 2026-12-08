/**
 * /api/planner/month?month=YYYY-MM&weekStart=0..6 (spec 19.6 PLN-154).
 *
 * The planned minutes and the tracked sessions of one calendar month, cut into weeks at the month edge, with the
 * month total. Totals are sums of days, never averages, and done minutes come back null (not measured) when no
 * session was logged in the span. Read only. Terms are not part of this route.
 */
import { z } from 'zod'
import { monthBounds, rollupMonth, type PeriodDay } from '@learning-hub/core/planner/periods'
import { listPlannedBlocks } from '@learning-hub/db/repos/planned-blocks'
import { listTimeLogs } from '@learning-hub/db/repos/tasks'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { blockSeat } from '@/server/seat-scope'
import { readQuery, withRoute } from '@/lib/api'

const querySchema = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'month must be YYYY-MM'),
  weekStart: z.coerce.number().int().min(0).max(6).default(1),
})

/** GET /api/planner/month */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const workspaceId = writeScope(principal).workspaceId
  const q = readQuery(req, querySchema)
  const { from, to } = monthBounds(q.month)
  const blocks = listPlannedBlocks(
    { from, to },
    { scope: writeScope(principal), seat: blockSeat(principal) },
  )
  const logs = listTimeLogs({ from, to, workspaceId })
  const byDay = new Map<string, PeriodDay>()
  const at = (date: string): PeriodDay => {
    let d = byDay.get(date)
    if (!d) byDay.set(date, (d = { date, plannedMinutes: 0, doneMinutes: 0, sessions: 0 }))
    return d
  }
  for (const b of blocks) at(b.date).plannedMinutes += b.minutes
  for (const l of logs) {
    const d = at(l.day)
    d.doneMinutes += Math.round(l.sessionMs / 60_000)
    d.sessions += 1
  }
  return Response.json({ ok: true, ...rollupMonth(q.month, q.weekStart, [...byDay.values()]) })
})

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = { public: false, scope: 'actor', capability: 'content.read' } as const
