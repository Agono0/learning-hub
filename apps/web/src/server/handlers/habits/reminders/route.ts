import { dayKey } from '@learning-hub/core/streaks'
import { planDueReminders } from '@learning-hub/core/habits/reminder-plan'
import { type NotificationPermission } from '@learning-hub/core/habits/reminders'
import { getHabitPlan, habitContextFor, listHabitEntries } from '@learning-hub/db/repos/habit-plans'
import { listHabits } from '@learning-hub/db/repos/habits'
import { getNotificationPrefs } from '@learning-hub/db/repos/notification-center'
import { tzOffsetFromQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { ROUTE_CAPABILITIES } from '@learning-hub/core/workspace/capabilities'

export const access = { public: false, scope: 'actor', capability: 'habits.read' } as const

/** "HH:MM" to minutes from midnight. */
function minutesOf(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return (h ?? 0) * 60 + (m ?? 0)
}

/**
 * GET /api/habits/reminders?tzOffset=N&sent=1,2&permission=granted
 *
 * Which habit reminders are due right now. Uses each habit's reminder time
 * from its plan, the notification center's quiet hours, and the planner in
 * core (one per habit per day, dropped in quiet hours, never late, skipped
 * when done, skipped or paused). The client shows what is due and sends
 * back the ids it already showed today in `sent`. Nothing is delivered
 * from here; Ramadan quiet hours are applied by the client, which holds
 * the practice profile settings.
 */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: ROUTE_CAPABILITIES.habitsRead })
  const url = new URL(req.url)
  const tz = tzOffsetFromQuery(req)
  const nowMs = Date.now()
  const local = new Date(nowMs - tz * 60_000)
  const nowMinutes = local.getUTCHours() * 60 + local.getUTCMinutes()
  const sent = new Set(
    (url.searchParams.get('sent') ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  )
  const raw = url.searchParams.get('permission')
  const permission: NotificationPermission = raw === 'granted' || raw === 'denied' ? raw : 'default'

  const prefs = getNotificationPrefs()
  const quiet = prefs.quietHours.enabled
    ? { fromMinutes: minutesOf(prefs.quietHours.start), toMinutes: minutesOf(prefs.quietHours.end) }
    : null

  const candidates = listHabits({ includeArchived: false, tzOffset: tz }).habits.map((h) => {
    const plan = getHabitPlan(h.id)
    return {
      id: String(h.id),
      name: h.name,
      ctx: habitContextFor(h.createdAt, plan),
      entries: listHabitEntries(h.id),
      cueMinutes: plan?.reminderMinutes ?? null,
    }
  })

  const result = planDueReminders({
    candidates,
    today: dayKey(new Date(nowMs), tz),
    nowMinutes,
    quiet,
    sentToday: sent,
    permission,
  })
  return Response.json(result)
})
