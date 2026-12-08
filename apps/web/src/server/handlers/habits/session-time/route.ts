import { dayKey } from '@learning-hub/core/streaks'
import { habitTimeCsv, habitTimeTotals } from '@learning-hub/core/habits/scene-link'
import { listHabits } from '@learning-hub/db/repos/habits'
import { listSessionRecords } from '@learning-hub/db/repos/sessions'
import { tzOffsetFromQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { ROUTE_CAPABILITIES } from '@learning-hub/core/workspace/capabilities'

export const access = { public: false, scope: 'actor', capability: 'habits.read' } as const

/**
 * GET /api/habits/session-time?tzOffset=N[&format=csv] (AMB-405)
 *
 * Time spent in sessions started from each habit over the last 30 days, as
 * seconds. Durations only: no rate, no ratio, no comparison. A habit with no
 * sessions reports zero. The link is by habit id, so a renamed habit keeps
 * its past time and shows today's name. It reads session records only, never
 * a habit's schedule or completion. `format=csv` returns the plain table.
 */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: ROUTE_CAPABILITIES.habitsRead })
  const tz = tzOffsetFromQuery(req)
  const today = dayKey(new Date(), tz)
  const habits = listHabits({ includeArchived: false, tzOffset: tz }).habits
  const totals = habitTimeTotals(
    listSessionRecords(writeScope(principal).workspaceId).map((r) => ({
      habitId: r.habitId ?? undefined,
      localDate: r.localDate,
      focusedSeconds: r.focusedSeconds,
    })),
    habits.map((h) => h.id),
    today,
  )
  if (new URL(req.url).searchParams.get('format') === 'csv') {
    const names = new Map(habits.map((h) => [h.id, h.name]))
    const csv = habitTimeCsv(
      totals.map((t) => ({ name: names.get(t.habitId) ?? '', seconds: t.seconds })),
    )
    return new Response(csv, {
      headers: { 'content-type': 'text/csv; charset=utf-8' },
    })
  }
  return Response.json({ today, totals })
})
