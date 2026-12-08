import { z } from 'zod'
import { eventBus } from '@learning-hub/core/events'
import { checkinHabit } from '@learning-hub/db/repos/habits'
import { dayKey } from '@learning-hub/core/streaks'
import { readJson, tzOffsetSchema, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { seatActor } from '@/server/seat-scope'
import { ROUTE_CAPABILITIES } from '@learning-hub/core/workspace/capabilities'

export const access = { public: false, scope: 'actor', capability: 'habits.write' } as const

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
 * The day is the caller's: `today` is built from the server clock and the client's offset and the
 * repo refuses any date but that day or the one before it (#5657), so the streak and the log agree
 * and one habit cannot mint an award per invented date.
 */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: ROUTE_CAPABILITIES.habitsWrite })
  const body = await readJson(req, checkinSchema)
  const today = dayKey(new Date(), body.tzOffset)

  const result = checkinHabit({
    habitId: body.habitId,
    date: today,
    today,
    note: body.note,
    now: new Date(),
    // Whose streak this extends (#8396): the caller's seat, from the session, never from the body.
    actorId: seatActor(principal),
  })

  if (result.notFound) return Response.json({ error: 'Habit not found' }, { status: 404 })
  // A refusal is a code, not a sentence: the screen renders its own keyed copy for a failed write
  // (lib/write-failure.ts), and a sentence built here could never be translated (#5657).
  if (result.archived) return Response.json({ ok: false, code: 'habit_archived' }, { status: 409 })
  if (result.outOfWindow)
    return Response.json({ ok: false, code: 'checkin_out_of_window' }, { status: 400 })
  if (result.alreadyDone) return Response.json({ ok: true, alreadyDone: true, date: result.date })

  // Fact after the commit: the habit was checked off for `result.date`.
  eventBus.emit('habit.checked', { habitId: body.habitId })
  return Response.json(
    { ok: true, alreadyDone: false, date: result.date, xpAwarded: result.xpAwarded },
    { status: 201 },
  )
})
