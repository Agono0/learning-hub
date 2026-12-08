/**
 * POST /api/study-sessions/[id]/end (PLN-132 rule 6): close a session with the tracked work
 * minutes, cards done and intervals completed. Break time is never in `workMinutes`. Ending an
 * already ended session returns it unchanged.
 */
import { z } from 'zod'
import * as studySessionsRepo from '@learning-hub/db/repos/study-sessions'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { errorJson } from '../../../errors'

export const access = { public: false, scope: 'actor', capability: 'study.state' } as const

type Ctx = { params: Promise<{ id: string }> }

const endSchema = z.object({
  workMinutes: z
    .number()
    .min(0)
    .max(24 * 60),
  cardsDone: z.number().int().min(0).max(100_000),
  intervalCount: z.number().int().min(0).max(1000),
})

export const POST = withRoute(async (req: Request, ctx: Ctx) => {
  // Ending a session writes the learner's own study state - work minutes, cards done, intervals
  // completed - so it asks `study.state`, which no scope grants (`packages/core/src/publicapi/
  // scopes.ts`): no API key reaches a session at all. `study_sessions` has no owner column, so this
  // capability is the whole gate, and it is correct while there is one learner.
  requirePrincipal(req, { capability: 'study.state' })
  const { id } = await ctx.params
  const body = await readJson(req, endSchema)
  const session = studySessionsRepo.endSession(id, body)
  if (!session) return errorJson({ error: 'Session not found', code: 'not_found' }, 404)
  return Response.json({ session })
})
