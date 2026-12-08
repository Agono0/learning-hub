/**
 * /api/planner/week-suggestions?day=YYYY-MM-DD&weekStart=0..6&availableMinutes=N (spec 19.6 PLN-153).
 *
 * Reads the planned blocks and the tracked sessions of the week that holds `day`, totals each day, and returns
 * the suggestions the fixed rule set raises (core `weekSuggestions`), with the figure behind each. Read only:
 * nothing is stored and no plan changes. `availableMinutes` is optional; without it the capacity rule is off
 * because a day's available time was not measured. Dismissals are the caller's, kept on the device, and passed
 * as `dismissed` keys (`<weekStart>:<rule>`).
 */
import { z } from 'zod'
import { planDayAdd, planDayRange, planWeekStart } from '@learning-hub/core/planner/plan-days'
import { weekSuggestions, type WeekDayFigures } from '@learning-hub/core/planner/week-suggestions'
import { listPlannedBlocks } from '@learning-hub/db/repos/planned-blocks'
import { listTimeLogs } from '@learning-hub/db/repos/tasks'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { blockSeat } from '@/server/seat-scope'
import { readQuery, withRoute } from '@/lib/api'

const querySchema = z.object({
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'day must be a day key (YYYY-MM-DD)'),
  weekStart: z.coerce.number().int().min(0).max(6).default(1),
  availableMinutes: z.coerce.number().int().min(0).max(1440).optional(),
  dismissed: z.string().max(400).optional(),
})

/** GET /api/planner/week-suggestions */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const workspaceId = writeScope(principal).workspaceId
  const q = readQuery(req, querySchema)
  const start = planWeekStart(q.day, q.weekStart)
  const end = planDayAdd(start, 6)
  const blocks = listPlannedBlocks(
    { from: start, to: end },
    { scope: writeScope(principal), seat: blockSeat(principal) },
  )
  const logs = listTimeLogs({ from: start, to: end, workspaceId })
  const days: WeekDayFigures[] = planDayRange(start, end).map((date) => ({
    date,
    plannedMinutes: blocks.filter((b) => b.date === date).reduce((n, b) => n + b.minutes, 0),
    doneMinutes: Math.round(
      logs.filter((l) => l.day === date).reduce((n, l) => n + l.sessionMs, 0) / 60_000,
    ),
    availableMinutes: q.availableMinutes ?? null,
  }))
  const dismissed = new Set((q.dismissed ?? '').split(',').filter(Boolean))
  return Response.json({
    ok: true,
    weekStart: start,
    weekEnd: end,
    days,
    suggestions: weekSuggestions(start, days, dismissed),
  })
})

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = { public: false, scope: 'actor', capability: 'content.read' } as const
