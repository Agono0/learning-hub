/**
 * /api/study-sessions (PLN-132).
 *
 *   POST  start a session. With a `block` it inherits the block's course, deck and remaining
 *         minutes; without one it is a queue start that adopts nothing. The core `decideStart`
 *         decides: 201 start, 200 `{resume:true}` when an open session for the block exists and
 *         the caller did not say `startAnother`, 422 with a named reason otherwise (a request
 *         over 100 cards is refused with the limit, never truncated).
 *   GET   ?from=&to= (ISO) live sessions that started in the range, with the work-minute total
 *         and the corrected-minute figure. Recomputed on every read, so a correction or delete
 *         is in the next answer.
 *
 * The planner block comes from the caller: this lane does not own the block table.
 */
import { z } from 'zod'
import * as studySessionsRepo from '@learning-hub/db/repos/study-sessions'
import { correctedMinutes } from '@learning-hub/core/study-session/corrections'
import { decideStart } from '@learning-hub/core/study-session/start'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { errorJson } from '../errors'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const startSchema = z.object({
  block: z
    .object({
      id: z.string().min(1).max(100),
      courseId: z.number().int().positive().nullish(),
      deckId: z.number().int().positive().nullish(),
      remainingMinutes: z
        .number()
        .min(0)
        .max(24 * 60),
      complete: z.boolean().optional(),
    })
    .optional(),
  cardCount: z.number().int().min(0).max(100_000).optional(),
  workMinutes: z.number().int().min(1).max(180).optional(),
  breakMinutes: z.number().int().min(1).max(60).optional(),
  startAnother: z.boolean().optional(),
})

const listSchema = z.object({
  from: z.string().datetime(),
  to: z.string().datetime(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  // The session belongs to the caller's workspace (#8327), taken from the principal and never from
  // the body, so a start cannot be filed into a workspace the caller does not hold. An install with
  // no workspace to name writes null, which is the install's own row.
  const { workspaceId } = writeScope(principal)
  const body = await readJson(req, startSchema)
  const open = body.block ? studySessionsRepo.findOpenForBlock(body.block.id) : undefined
  const decision = decideStart({ ...body, openSessionForBlock: open ? { id: open.id } : null })
  if (decision.kind === 'resume') {
    return Response.json({ resume: true, sessionId: decision.sessionId })
  }
  if (decision.kind === 'refused') {
    const r = decision.refusal
    const message =
      r.code === 'too-many-cards'
        ? `A session holds at most ${r.limit} cards, ${r.requested} were asked for`
        : r.code === 'block-complete'
          ? 'This block is complete. Start a new session without a block.'
          : 'This block has no time left'
    return errorJson({ error: message, code: r.code, detail: r }, 422)
  }
  const session = studySessionsRepo.startSession(decision.plan, { workspaceId })
  return Response.json({ session, plan: decision.plan }, { status: 201 })
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const q = readQuery(req, listSchema)
  const sessions = studySessionsRepo.listSessions({ fromIso: q.from, toIso: q.to })
  return Response.json({
    sessions,
    totalMinutes: sessions.reduce((n, s) => n + s.minutes, 0),
    correctedMinutes: correctedMinutes(sessions),
  })
})
