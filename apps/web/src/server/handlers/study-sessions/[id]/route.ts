/**
 * /api/study-sessions/[id] (PLN-133).
 *
 *   PATCH   correct one session's start and end, with a reason from the short list and an optional
 *           note. `allowParallel` is the user's parallel-work setting, sent by the client; without
 *           it an overlap is refused with 409 and both session ids named.
 *   DELETE  delete one session (soft), with a reason. The body carries the reason.
 *
 * Both write an audit row with the before and after values. Neither reads or writes review logs
 * or card scheduling, so a correction cannot change a card's due date.
 */
import { z } from 'zod'
import * as studySessionsRepo from '@learning-hub/db/repos/study-sessions'
import {
  STUDY_CORRECTION_REASONS,
  STUDY_NOTE_MAX,
} from '@learning-hub/core/study-session/corrections'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { errorJson } from '../../errors'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit'],
} as const

type Ctx = { params: Promise<{ id: string }> }

const reason = z.enum(STUDY_CORRECTION_REASONS)
const note = z.string().max(STUDY_NOTE_MAX).optional()

const patchSchema = z.object({
  startedAt: z.string().datetime().optional(),
  endedAt: z.string().datetime().optional(),
  reason,
  note,
  allowParallel: z.boolean().optional(),
})
const deleteSchema = z.object({ reason, note })

const MESSAGES: Record<string, string> = {
  'bad-time': 'That time is not valid',
  'end-before-start': 'The end must be after the start',
  'in-the-future': 'A session cannot end in the future',
  'note-too-long': 'The note is too long',
  'nothing-to-change': 'Nothing changed',
  overlap: 'This overlaps another session',
}

function respond(r: ReturnType<typeof studySessionsRepo.correctSession>): Response {
  if (r.ok) return Response.json({ session: r.session, edit: r.edit })
  if (r.reason === 'not_found')
    return errorJson({ error: 'Session not found', code: 'not_found' }, 404)
  const e = r.error
  return errorJson(
    { error: MESSAGES[e.code] ?? 'Invalid correction', code: e.code, detail: e },
    e.code === 'overlap' ? 409 : 400,
  )
}

export const PATCH = withRoute(async (req: Request, ctx: Ctx) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const { id } = await ctx.params
  const body = await readJson(req, patchSchema)
  return respond(
    studySessionsRepo.correctSession(
      id,
      { startedAt: body.startedAt, endedAt: body.endedAt, reason: body.reason, note: body.note },
      { allowParallel: body.allowParallel === true },
    ),
  )
})

export const DELETE = withRoute(async (req: Request, ctx: Ctx) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const { id } = await ctx.params
  const body = await readJson(req, deleteSchema)
  return respond(
    studySessionsRepo.correctSession(
      id,
      { delete: true, reason: body.reason, note: body.note },
      { allowParallel: false },
    ),
  )
})
