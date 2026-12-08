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
import { dayWorkload, weekTotals } from '@learning-hub/core/planner/workload'
import { planWeekStart, planDayAdd } from '@learning-hub/core/planner/plan-days'
import { isValidZone } from '@learning-hub/core/time-prefs/zone'
import { listPlannedBlocks } from '@learning-hub/db/repos/planned-blocks'
import { listTimeLogs } from '@learning-hub/db/repos/tasks'
import { pace } from '@learning-hub/core/study-plan-rules'
import {
  LOOKAHEAD_DAYS,
  overcommitOffer,
  type DayLoad,
} from '@learning-hub/core/study-plan-rules/session-breaks'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { blockSeat } from '@/server/seat-scope'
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
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const workspaceId = writeScope(principal).workspaceId
  const q = readQuery(req, querySchema)
  const planScope = writeScope(principal)
  const seat = blockSeat(principal)
  const blocks = listPlannedBlocks({ from: q.day, to: q.day }, { scope: planScope, seat })
  const logs = listTimeLogs({ day: q.day, workspaceId })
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
    const sessions = listTimeLogs({ from: planDayAdd(start, -1), to: planDayAdd(start, 7), workspaceId })
      .filter((l) => l.startedAt)
      .map((l) => ({ startedAt: l.startedAt as string, minutes: l.sessionMs / 60_000 }))
    week = weekTotals(sessions, q.day, q.weekStart, q.zone)
  }
  // PLN-181: seven days ending on `day`, planned minutes against tracked minutes. The plan has no
  // done flag on a block, so the unit here is minutes and the response says so. Two misses in a row
  // under half the target, with a gap, is "behind"; fewer than five planned days says there is not
  // enough data rather than guessing.
  const windowStart = planDayAdd(q.day, -6)
  const plannedByDay = new Map<string, number>()
  for (const b of listPlannedBlocks({ from: windowStart, to: q.day }, { scope: planScope, seat })) {
    plannedByDay.set(b.date, (plannedByDay.get(b.date) ?? 0) + b.minutes)
  }
  const trackedByDay = new Map<string, number>()
  for (const l of listTimeLogs({ from: windowStart, to: q.day, workspaceId })) {
    if (!l.day) continue
    trackedByDay.set(l.day, (trackedByDay.get(l.day) ?? 0) + l.sessionMs / 60_000)
  }
  const last7: pace.DayResult[] = Array.from({ length: 7 }, (_, i) => {
    const key = planDayAdd(windowStart, i)
    return {
      day: key,
      target: plannedByDay.get(key) ?? 0,
      done: Math.round(trackedByDay.get(key) ?? 0),
    }
  })
  // PLN-111: a full day never decides for the person. When the day is over its available minutes
  // the answer carries the next day that has room, assuming the same study time on every later day,
  // and both choices (move the work, or schedule it anyway outside hours). It is a preview of the
  // offer: nothing is moved or stored here.
  let overcommit = null
  if (day.overcommitted) {
    const firstAhead = planDayAdd(q.day, 1)
    const ahead = new Map<string, number>()
    for (const b of listPlannedBlocks(
      { from: firstAhead, to: planDayAdd(q.day, LOOKAHEAD_DAYS) },
      { scope: planScope, seat },
    )) {
      ahead.set(b.date, (ahead.get(b.date) ?? 0) + b.minutes)
    }
    const days: DayLoad[] = Array.from({ length: LOOKAHEAD_DAYS }, (_, i) => {
      const key = planDayAdd(firstAhead, i)
      return { day: key, freeMinutes: Math.max(0, q.availableMinutes - (ahead.get(key) ?? 0)) }
    })
    overcommit = {
      needMinutes: day.overByMinutes,
      assumption: 'same-available-minutes-every-day',
      offer: overcommitOffer(days, day.overByMinutes),
    }
  }
  return Response.json({
    ok: true,
    day: { ...day, blockCount: blocks.length, trackedSessions: logs.length },
    week,
    overcommit,
    slippage: { unit: 'minutes', ...pace.slippage(last7) },
  })
})

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = { public: false, scope: 'actor', capability: 'content.read' } as const
