import { z } from 'zod'
import { eventBus } from '@learning-hub/core/events'
import { checkinHabit } from '@learning-hub/db/repos/habits'
import { dayKey } from '@learning-hub/core/streaks'
import { readJson, tzOffsetSchema, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { ROUTE_CAPABILITIES } from '@learning-hub/core/workspace/capabilities'

const checkinSchema = z.object({
  habitId: z.coerce.number().int().positive('habitId is required'),
  note: z.string().optional(),
  tzOffset: tzOffsetSchema,
})

/**
 * POST /api/habits/checkin { habitId, note?, tzOffset? }
 * → habit_logs row (one per habit/day) + XP (source 'habit') + streak activity.
 * Idempotent per day: a second check-in returns 200 with alreadyDone: true and
 * does NOT pay XP again. The whole checkin (log + XP + streak) is one
 * transaction; the streak block is the shared updateStreakInTx helper.
 * Note: the streak itself buckets days in UTC (updateStreakInTx has no offset
 * parameter) — the tzOffset only shifts the habit-log `date` key.
 */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: ROUTE_CAPABILITIES.habitsWrite })
  const body = await readJson(req, checkinSchema)
  const today = dayKey(new Date(), body.tzOffset)

  const result = checkinHabit({
    habitId: body.habitId,
    date: today,
    note: body.note,
    now: new Date(),
  })

  if (result.notFound) return Response.json({ error: 'Habit not found' }, { status: 404 })
  if (result.alreadyDone) return Response.json({ ok: true, alreadyDone: true, date: result.date })

  // Fact after the commit: the habit was checked off for `result.date`.
  eventBus.emit('habit.checked', { habitId: body.habitId })
  return Response.json(
    { ok: true, alreadyDone: false, date: result.date, xpAwarded: result.xpAwarded },
    { status: 201 },
  )
})
