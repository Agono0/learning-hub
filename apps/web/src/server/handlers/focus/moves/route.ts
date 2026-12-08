/**
 * /api/focus/moves - the session a person offers to their other device (spec 08 file 29, AMB-2902,
 * F22).
 *
 * The transport is the app's own HTTP API with short polling - the same mechanism the pairing uses
 * and a **different frame**, which is the whole point of a separate endpoint. The pairing carries
 * `running`, `ended` and `plannedEndMs`; this carries `MovedSession` from
 * `packages/core/src/focus/resume/device-move.ts` - `elapsedSeconds`, `subject`, `breakIntervalMin`,
 * `breakLengthMin`, `plannedMinutes` - and nothing else. A pairing frame with a subject in it would be the leak
 * `privacy.ts` refuses, and a move frame carrying `running` would be a second place deciding what a
 * session is.
 *
 * What never crosses is named by the module that defines the frame: `LOCAL_TO_DEVICE` (a scene, a
 * sound, a volume) stays on the device that made it, and `notesFollowSession()` keeps notes where
 * they were written. Neither has a column to land in.
 *
 * Keyed on the caller's own actor id and never on a workspace: a session belongs to a person, and
 * both devices in a move are that person's.
 */
import { z } from 'zod'
import { movedSession } from '@learning-hub/core/focus/resume/device-move'
import { pendingMoveFor, publishMove } from '@learning-hub/db/repos/focus-session-moves'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'study.state' } as const

const publishSchema = z.object({
  elapsedSeconds: z.number().min(0).max(24 * 60 * 60),
  subject: z.string().trim().max(200).nullable().optional(),
  breakIntervalMin: z.number().int().min(1).max(180),
  breakLengthMin: z.number().int().min(1).max(60).nullable().optional(),
  // The session's own length, so it does not change when it changes device.
  plannedMinutes: z.number().int().min(1).max(180),
})

/** GET /api/focus/moves - the move this person has not taken yet, or null. */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'study.state' })
  return Response.json({ ok: true, move: pendingMoveFor(principal.actorId) })
})

/**
 * POST /api/focus/moves - offer a running session to the person's other device.
 *
 * One open offer at a time. Publishing while one is unclaimed is refused rather than merged: two
 * sessions across one person's devices is the state this feature exists to prevent, and choosing
 * which to keep would be a guess. The device that loses the session calls `recordMove` from the same
 * core module once this answers 201, so its tab says the session moved exactly once.
 */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'study.state' })
  const body = await readJson(req, publishSchema)
  if (pendingMoveFor(principal.actorId) !== null) {
    throw new ApiError(
      409,
      'A move is already waiting for your other device',
      undefined,
      'move_pending',
    )
  }
  const frame = movedSession({
    elapsedSeconds: body.elapsedSeconds,
    subject: body.subject ?? null,
    breakIntervalMin: body.breakIntervalMin,
    breakLengthMin: body.breakLengthMin ?? null,
    plannedMinutes: body.plannedMinutes,
  })
  const move = publishMove({
    id: crypto.randomUUID(),
    actorId: principal.actorId,
    publishedAtMs: Date.now(),
    ...frame,
  })
  return Response.json({ ok: true, move }, { status: 201 })
})
