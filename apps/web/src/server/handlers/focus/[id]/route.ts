import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ensurePluginsLoaded } from '@/lib/plugins'
import { awardXp } from '@learning-hub/db/repos/xp'
import { updateStreakInTx } from '@learning-hub/db/review-service'
import { focusSessions } from '@learning-hub/db/schema/08-addiction-helper'
import { endOpenPairingsForActor } from '@learning-hub/db/repos/focus-pairings'
import { withTransaction } from '@learning-hub/db/transaction'
import { XP_REWARDS } from '@learning-hub/core/xp'
import { eventBus } from '@learning-hub/core/events'
import { readJson, tzOffsetSchema, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { seatActor } from '@/server/seat-scope'

export const access = { public: false, scope: 'actor', capability: 'study.state' } as const

type Params = { params: Promise<{ id: string }> }

const endSessionSchema = z.object({
  actualMinutes: z.number().min(0).optional(),
  leaks: z.number().int().min(0).optional(),
  completed: z.boolean().optional(),
  mood: z.number().int().min(1).max(5).optional(),
  notes: z.string().optional(),
  // A running block may be extended or relabelled from either screen (spec 08 file 17, AMB-1702):
  // the end moves, the record's length follows, and the session stays open.
  plannedMinutes: z.number().int().min(1).max(600).optional(),
  task: z.string().max(200).optional(),
  // Where the caller is, for the streak day this completion records (#5654).
  tzOffset: tzOffsetSchema,
})

/**
 * PATCH /api/focus/[id] { actualMinutes, leaks, completed, mood?, notes?, plannedMinutes?, task? }
 * — end a session, or move its end and relabel it while it runs. Completing pays XP
 * (source 'focus') and records streak activity via the shared updateStreakInTx helper, all in one
 * transaction so the session state and its rewards commit atomically.
 *
 * Only a body that carries an end (`actualMinutes` or `completed`) closes the row: an extension
 * or a new task label must not stamp `endedAt`, or the block would end the moment it was extended.
 */
export const PATCH = withRoute(async (req: Request, { params }: Params) => {
  const principal = requirePrincipal(req, { capability: 'study.state' })
  await ensurePluginsLoaded() // plugins must be registered before events can fire
  const { id } = await params
  const sessionId = Number.parseInt(id, 10)
  if (!Number.isInteger(sessionId)) return Response.json({ error: 'Invalid id' }, { status: 400 })
  // The id comes from the address, and `study.state` says what the caller may do in their
  // workspace, not whose block this is: a focus block belongs to the actor who started it, so the
  // row is selected by both. A block of somebody else's answers the same 404 a missing one does,
  // and the update below carries the same pair rather than trusting the read above it (#7089).
  // A block written before `actor_id` existed has null there and matches nobody, which is the
  // rule the column's own comment states: nobody can prove who owns that block.
  const [existing] = db
    .select()
    .from(focusSessions)
    .where(and(eq(focusSessions.id, sessionId), eq(focusSessions.actorId, principal.actorId)))
    .all()
  if (!existing) return Response.json({ error: 'Session not found' }, { status: 404 })

  const body = await readJson(req, endSessionSchema)
  const isEnding = body.actualMinutes !== undefined || body.completed !== undefined
  const actualMinutes =
    body.actualMinutes !== undefined && Number.isFinite(body.actualMinutes)
      ? Math.round(body.actualMinutes * 10) / 10
      : undefined
  const notes = body.notes !== undefined ? body.notes : existing.notes
  const task =
    body.task !== undefined ? (body.task.trim() === '' ? null : body.task.trim()) : existing.task

  const result = withTransaction((tx) => {
    const [row] = tx
      .update(focusSessions)
      .set({
        // Re-PATCHing an ended session (e.g. adding mood/notes) keeps its end time, and a PATCH
        // that only moves the end of a running block does not end it.
        endedAt: existing.endedAt ?? (isEnding ? new Date().toISOString() : null),
        plannedMinutes: body.plannedMinutes ?? existing.plannedMinutes,
        task,
        actualMinutes: actualMinutes ?? existing.actualMinutes,
        leaks: body.leaks ?? existing.leaks,
        completed: existing.endedAt ? existing.completed : (body.completed ?? existing.completed),
        mood: body.mood !== undefined ? body.mood : existing.mood,
        notes,
      })
      .where(and(eq(focusSessions.id, sessionId), eq(focusSessions.actorId, principal.actorId)))
      .returning()
      .all()

    let xpAwarded = 0
    // XP only for the transition of a still-open session to completed — an
    // abandoned or early-exited session (endedAt set) can't be completed later.
    if (body.completed && !existing.completed && !existing.endedAt) {
      // Rule 7: XP via the canonical awardXp path (repos/xp.ts).
      awardXp(tx, {
        source: 'focus',
        meta: { sessionId, plannedMinutes: existing.plannedMinutes, task: existing.task },
      })
      xpAwarded = XP_REWARDS.focusSession
      // focus work counts toward the streak, in the caller's own day (#5654)
      updateStreakInTx(tx, new Date(), body.tzOffset, new Date(), seatActor(principal))
    }

    return { row, xpAwarded }
  })

  // F20: a pairing does not outlive the session it was made for. Ending this block ends it for both,
  // so the other person's next poll answers `ended` instead of a partner who is gone. The call is
  // keyed on the actor alone - a person sits on both sides of their own pairing - so it needs no
  // workspace and cannot reach anyone else's, and it runs after the commit so a pairing write can
  // never take a finished session down with it.
  if (isEnding) endOpenPairingsForActor(principal.actorId, Date.now())

  // Completion transitioned this request (the same branch that pays XP) —
  // publish focus.completed after the commit, so listeners see durable state.
  if (result.xpAwarded > 0) {
    eventBus.emit('focus.completed', {
      durationMs: Math.round((result.row.actualMinutes ?? 0) * 60_000),
    })
  }

  return Response.json({ session: result.row, xpAwarded: result.xpAwarded })
})
