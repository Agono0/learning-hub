import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { ensurePluginsLoaded } from '@/lib/plugins'
import { awardXp, focusSessions, withTransaction, updateStreakInTx } from '@learning-hub/db'
import { XP_REWARDS, eventBus } from '@learning-hub/core'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

type Params = { params: Promise<{ id: string }> }

const endSessionSchema = z.object({
  actualMinutes: z.number().min(0).optional(),
  leaks: z.number().int().min(0).optional(),
  completed: z.boolean().optional(),
  mood: z.number().int().min(1).max(5).optional(),
  notes: z.string().optional(),
  // An extension changes the block's length or label without ending it.
  plannedMinutes: z.number().int().min(1).max(600).optional(),
  task: z.string().optional(),
})

/**
 * PATCH /api/focus/[id] { actualMinutes?, leaks?, completed?, mood?, notes?, plannedMinutes?, task? }
 * — update a session. A body that carries `actualMinutes` or `completed` ends
 * it; a body with only progress fields (an extension, mood, notes, leaks)
 * leaves it open. Completing pays XP (source 'focus') and records streak
 * activity via the shared updateStreakInTx helper, all in one transaction so
 * the session state and its rewards commit atomically.
 */
export const PATCH = withRoute(async (req: Request, { params }: Params) => {
  requirePrincipal(req)
  await ensurePluginsLoaded() // plugins must be registered before events can fire
  const { id } = await params
  const sessionId = Number.parseInt(id, 10)
  if (!Number.isInteger(sessionId)) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const [existing] = db.select().from(focusSessions).where(eq(focusSessions.id, sessionId)).all()
  if (!existing) return Response.json({ error: 'Session not found' }, { status: 404 })

  const body = await readJson(req, endSessionSchema)
  const actualMinutes =
    body.actualMinutes !== undefined && Number.isFinite(body.actualMinutes)
      ? Math.round(body.actualMinutes * 10) / 10
      : undefined
  const notes = body.notes !== undefined ? body.notes : existing.notes
  // Only these two fields close a session. Anything else is progress on an open one.
  const isEnding = body.actualMinutes !== undefined || body.completed !== undefined

  const result = withTransaction((tx) => {
    const [row] = tx
      .update(focusSessions)
      .set({
        // Re-PATCHing an ended session (e.g. adding mood/notes) keeps its end time;
        // a PATCH that does not end the session (an extension) leaves it open.
        endedAt: existing.endedAt ?? (isEnding ? new Date().toISOString() : null),
        plannedMinutes: existing.endedAt
          ? existing.plannedMinutes
          : (body.plannedMinutes ?? existing.plannedMinutes),
        task: body.task !== undefined ? body.task : existing.task,
        actualMinutes: actualMinutes ?? existing.actualMinutes,
        leaks: body.leaks ?? existing.leaks,
        completed: existing.endedAt ? existing.completed : (body.completed ?? existing.completed),
        mood: body.mood !== undefined ? body.mood : existing.mood,
        notes,
      })
      .where(eq(focusSessions.id, sessionId))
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
      // focus work counts toward the streak
      updateStreakInTx(tx, new Date())
    }

    return { row, xpAwarded }
  })

  // Completion transitioned this request (the same branch that pays XP) —
  // publish focus.completed after the commit, so listeners see durable state.
  if (result.xpAwarded > 0) {
    eventBus.emit('focus.completed', {
      durationMs: Math.round((result.row.actualMinutes ?? 0) * 60_000),
    })
  }

  return Response.json({ session: result.row, xpAwarded: result.xpAwarded })
})
