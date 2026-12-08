import { dateRange, shiftHabitDate } from '@learning-hub/core/habits/schedule'
import { dayKey } from '@learning-hub/core/streaks'
import { habitStats } from '@learning-hub/core/habits/stats'
import { isPaused } from '@learning-hub/core/habits/schedule'
import { canSkip, planRepair } from '@learning-hub/core/habits/streak'
import { getHabitPlan, habitContextFor, listHabitEntries } from '@learning-hub/db/repos/habit-plans'
import { getHabit } from '@learning-hub/db/repos/habits'
import { tzOffsetFromQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireRowInCallerWorkspace } from '@/server/row-workspace'
import { ROUTE_CAPABILITIES } from '@learning-hub/core/workspace/capabilities'

export const access = { public: false, scope: 'actor', capability: 'habits.read' } as const

type Params = { params: Promise<{ id: string }> }

/**
 * GET /api/habits/[id]/insights?tzOffset=N: the stats card and the calendar
 * strip for one habit. Returns the 7/30/90 day adherence with separate
 * counts, the trend, the streaks, the last 90 days as a day list (state per
 * day, scheduled or not, paused or not) and whether Skip and Repair can be
 * used right now. All rules come from the core habit module.
 */
export const GET = withRoute(async (req: Request, { params }: Params) => {
  const principal = requirePrincipal(req, { capability: ROUTE_CAPABILITIES.habitsRead })
  const habitId = Number.parseInt((await params).id, 10)
  if (!Number.isInteger(habitId)) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const habit = getHabit(habitId)
  if (!habit) return Response.json({ error: 'Habit not found' }, { status: 404 })
  requireRowInCallerWorkspace(habit.workspaceId, principal.workspaceId)

  const tz = tzOffsetFromQuery(req)
  const today = dayKey(new Date(), tz)
  const plan = getHabitPlan(habitId)
  const ctx = habitContextFor(habit.createdAt, plan)
  const entries = listHabitEntries(habitId)
  const byDate = new Map(entries.map((e) => [e.localDate, e.state]))

  const days = dateRange(shiftHabitDate(today, -89), today).map((date) => ({
    date,
    state: byDate.get(date) ?? null,
    paused: isPaused(ctx.pause, date),
  }))

  return Response.json({
    today,
    plan,
    stats: habitStats(ctx, entries, today),
    days,
    canSkip: canSkip(ctx, entries, today),
    repair: planRepair(ctx, entries, today),
  })
})
