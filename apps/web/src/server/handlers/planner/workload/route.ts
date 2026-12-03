/**
 * /api/planner/workload?day=YYYY-MM-DD&availableMinutes=N: planned versus actual study time of one day
 * (spec 19.2 PLN-113).
 *
 * Planned is the minutes of the day's planned blocks. Actual is the tracked sessions that count toward the day.
 * Available is what the learner has for that day, passed by the caller (study hours minus calendar events), and
 * the route says which side is larger. The warning never blocks anything. Weekly totals take `weekStart` (0 to 6)
 * and an IANA `zone` so a week with a daylight saving change totals the same sessions on the same days.
 */
import { z } from 'zod'
import { dayWorkload, isValidZone, weekTotals, planWeekStart, planDayAdd } from '@learning-hub/core'
import { listPlannedBlocks, listTimeLogs } from '@learning-hub/db'
import { requirePrincipal } from '@/lib/auth'
import { ApiError, readQuery, withRoute } from '@/lib/api'

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/

const querySchema = z.object({
  day: z.string().regex(DAY_KEY, 'day must be a day key (YYYY-MM-DD)'),
  availableMinutes: z.coerce.number().int().min(0).max(1440),
  weekStart: z.coerce.number().int().min(0).max(6).optional(),
  zone: z.string().max(64).optional(),
})

/** GET /api/planner/workload */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const q = readQuery(req, querySchema)
  const blocks = listPlannedBlocks({ from: q.day, to: q.day })
  const logs = listTimeLogs({ day: q.day })
  const trackedMinutes = Math.round(logs.reduce((n, l) => n + l.sessionMs, 0) / 60_000)
  const plannedMinutes = blocks.reduce((n, b) => n + b.minutes, 0)

  // One pseudo task per source so the helper does the arithmetic and the warning rule in one place.
  const day = dayWorkload(
    q.day,
    [{ id: 0, estimateMinutes: plannedMinutes, trackedMinutes }],
    q.availableMinutes,
  )

  let week = null
  if (q.weekStart !== undefined) {
    if (q.zone === undefined || !isValidZone(q.zone)) {
      throw new ApiError(400, 'weekStart needs a valid IANA zone, such as Africa/Cairo')
    }
    const start = planWeekStart(q.day, q.weekStart)
    const sessions = listTimeLogs({ from: planDayAdd(start, -1), to: planDayAdd(start, 7) })
      .filter((l) => l.startedAt)
      .map((l) => ({ startedAt: l.startedAt as string, minutes: l.sessionMs / 60_000 }))
    week = weekTotals(sessions, q.day, q.weekStart, q.zone)
  }
  return Response.json({
    ok: true,
    day: { ...day, blockCount: blocks.length, trackedSessions: logs.length },
    week,
  })
})

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = { public: false, scope: 'workspace-member' } as const
