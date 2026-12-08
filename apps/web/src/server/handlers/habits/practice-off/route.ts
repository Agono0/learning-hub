import { dayKey } from '@learning-hub/core/streaks'
import { removePrayerAnchors } from '@learning-hub/core/practices/prayer'
import { getHabitPlan, saveHabitPlan } from '@learning-hub/db/repos/habit-plans'
import { listHabits } from '@learning-hub/db/repos/habits'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { ROUTE_CAPABILITIES } from '@learning-hub/core/workspace/capabilities'

export const access = { public: false, scope: 'actor', capability: 'habits.write' } as const

/**
 * POST /api/habits/practice-off (AMB-306 rule 4)
 *
 * Called when the user turns the practice profile off. Every habit stacked
 * on the prayer anchor loses only that link (its stack parent becomes
 * none). Habits, plans and history are kept. Returns how many changed so
 * the settings page can say so.
 */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: ROUTE_CAPABILITIES.habitsWrite })
  const habits = listHabits({ includeArchived: true }).habits
  const nodes = habits.map((h) => ({
    id: String(h.id),
    stackAfter: getHabitPlan(h.id)?.stackAfter ?? null,
  }))
  const { changed } = removePrayerAnchors(nodes)
  const today = dayKey(new Date())
  for (const id of changed) saveHabitPlan(Number(id), { stackAfter: null }, today)
  return Response.json({ ok: true, count: changed.length })
})
