/**
 * /api/reminders/catchup — reminders that came due while the app was closed
 * (spec 13 RMD-005, spec 36 NTF-005).
 *
 * GET  answers with the plan: the time-critical ones one by one and everything
 *      else as one group, inside the 24 hour window. Nothing is written here, so
 *      opening the page twice cannot acknowledge anything by itself.
 * POST acknowledges the ids the surface dismissed. The due moment is taken from
 *      the server's own plan, never from the request, so a stale or crafted id
 *      can only ever dismiss a reminder that is genuinely due right now.
 */
import { z } from 'zod'
import { acknowledgeReminders, collectDueReminders } from '@learning-hub/db/repos/reminder-catchup'
import {
  buildCatchup,
  planIds,
  type ReminderCatchupPlan,
} from '@learning-hub/core/reminders/catchup'
import { MISSED_WINDOW_HOURS } from '@learning-hub/core/reminders/schedule'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const acknowledgeSchema = z.object({
  ids: z.array(z.string().min(3).max(80)).min(1).max(200),
})

function planAt(nowMs: number): ReminderCatchupPlan {
  return buildCatchup(collectDueReminders({ nowMs }), nowMs, MISSED_WINDOW_HOURS)
}

function payload(plan: ReminderCatchupPlan, nowMs: number, extra: Record<string, unknown> = {}) {
  return {
    ok: true,
    plan,
    windowHours: MISSED_WINDOW_HOURS,
    generatedAt: new Date(nowMs).toISOString(),
    ...extra,
  }
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const nowMs = Date.now()
  return Response.json(payload(planAt(nowMs), nowMs))
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, acknowledgeSchema)
  const nowMs = Date.now()
  const plan = planAt(nowMs)
  const known = new Map([...plan.individual, ...plan.group].map((item) => [item.id, item]))
  const requested = [...new Set(body.ids)].filter((id) => known.has(id))
  const acknowledged = acknowledgeReminders(
    requested.map((id) => ({ id, dueAt: known.get(id)!.dueAt })),
    new Date(nowMs).toISOString(),
  )
  return Response.json(
    payload(planAt(nowMs), nowMs, {
      acknowledged,
      // Ids the caller named that are not due any more (already dismissed, or the
      // reminder was cancelled or completed): reported, never silently swallowed.
      ignored: body.ids.filter((id) => !known.has(id)),
      requested: planIds(plan).length,
    }),
  )
})
