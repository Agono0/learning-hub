import { z } from 'zod'
import { dayKey } from '@learning-hub/core/streaks'
import { effectiveCheckDate, isDayOpen, isEntryLocked } from '@learning-hub/core/habits/streak'
import { targetReached } from '@learning-hub/core/habits/schedule'
import { canSkip, planRepair } from '@learning-hub/core/habits/streak'
import {
  deleteHabitEntry,
  getHabitPlan,
  habitContextFor,
  listHabitEntries,
  upsertHabitEntry,
} from '@learning-hub/db/repos/habit-plans'
import { getHabit } from '@learning-hub/db/repos/habits'
import { readJson, tzOffsetSchema, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireRowInCallerWorkspace } from '@/server/row-workspace'
import { ROUTE_CAPABILITIES } from '@learning-hub/core/workspace/capabilities'

export const access = { public: false, scope: 'actor', capability: 'habits.write' } as const

type Params = { params: Promise<{ id: string }> }

const dateText = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')

const actionSchema = z.object({
  action: z.enum(['check', 'skip', 'repair', 'uncheck']),
  /** Local date; defaults to today (or yesterday for a late night check). */
  date: dateText.optional(),
  value: z.number().nonnegative().optional(),
  tzOffset: tzOffsetSchema,
})

/**
 * POST /api/habits/[id]/entries { action, date?, value?, tzOffset }
 *  - check: marks the day done. Without a date it uses the late night rule
 *    and the answer says when it counted for the previous day. A target with
 *    a value needs a value that reaches it.
 *  - skip: a planned skip, at most 2 per 30 days, only for today or a day
 *    that ended less than 24 hours ago.
 *  - repair: covers the trailing 1 or 2 missed days, once per 30 days.
 *  - uncheck: undoes an entry exactly within 24 hours, then it is locked.
 * Dates are local date strings; no UTC instant is stored.
 */
export const POST = withRoute(async (req: Request, { params }: Params) => {
  const principal = requirePrincipal(req, { capability: ROUTE_CAPABILITIES.habitsWrite })
  const habitId = Number.parseInt((await params).id, 10)
  if (!Number.isInteger(habitId)) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const habit = getHabit(habitId)
  if (!habit) return Response.json({ error: 'Habit not found' }, { status: 404 })
  requireRowInCallerWorkspace(habit.workspaceId, principal.workspaceId)

  const body = await readJson(req, actionSchema)
  const nowMs = Date.now()
  const plan = getHabitPlan(habitId)
  const ctx = habitContextFor(habit.createdAt, plan)
  const today = dayKey(new Date(nowMs), body.tzOffset)
  const entries = listHabitEntries(habitId)
  const bad = (error: string) => Response.json({ error }, { status: 400 })

  if (body.action === 'check' || body.action === 'skip') {
    let date = body.date
    let countedForPrevious = false
    if (!date) {
      const eff =
        body.action === 'check'
          ? effectiveCheckDate(nowMs, body.tzOffset, plan?.lateNight ?? false)
          : { date: today, countedForPrevious: false }
      date = eff.date
      countedForPrevious = eff.countedForPrevious
    }
    if (date > today) return bad('That day has not started yet.')
    if (!isDayOpen(date, nowMs, body.tzOffset)) return bad('That day is locked.')
    if (body.action === 'check') {
      if (plan?.target && !targetReached(plan.target, body.value ?? 0)) {
        return bad('The value does not reach the target yet.')
      }
      upsertHabitEntry({ habitId, localDate: date, state: 'done', value: body.value ?? null })
      return Response.json({ ok: true, date, countedForPrevious }, { status: 201 })
    }
    if (!canSkip(ctx, entries, date)) {
      return bad('No skips left in the last 30 days, or the day is already done.')
    }
    upsertHabitEntry({ habitId, localDate: date, state: 'skipped' })
    return Response.json({ ok: true, date }, { status: 201 })
  }

  if (body.action === 'repair') {
    const repair = planRepair(ctx, entries, today)
    if (!repair.available)
      return Response.json(
        { error: 'Repair is not available', reason: repair.reason },
        { status: 400 },
      )
    for (const d of repair.days) upsertHabitEntry({ habitId, localDate: d, state: 'repaired' })
    return Response.json({ ok: true, days: repair.days }, { status: 201 })
  }

  // uncheck
  const date = body.date ?? today
  const entry = entries.find((e) => e.localDate === date)
  if (!entry) return Response.json({ error: 'Nothing to undo' }, { status: 404 })
  if (entry.source === 'legacy') return bad('This check-in came from the old log and stays.')
  if (isEntryLocked(Date.parse(entry.createdAt), nowMs)) {
    return bad('Locked: an entry can be undone within 24 hours only.')
  }
  deleteHabitEntry(habitId, date)
  return Response.json({ ok: true, date })
})
