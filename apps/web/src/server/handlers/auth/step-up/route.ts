/**
 * Step-up proofs (PRM-351 to PRM-353).
 *
 * GET /api/auth/step-up?sessionId=&action= — whether this action may go ahead right now, with the
 * minutes left on a fresh proof or the lock still running. The dialog calls it before showing a
 * field, so a person is never asked to type a password for an action that is already proven.
 *
 * POST /api/auth/step-up — record one proof result. A success stores the proof for its action; a
 * failure counts toward the lock, and the reply says how many attempts are left.
 */
import { z } from 'zod'
import {
  checkStepUp,
  clearStepUpFailures,
  recordStepUpFailure,
  recordStepUpProof,
} from '@learning-hub/db'
import { STEP_UP_ACTIONS, STEP_UP_MINUTES } from '@learning-hub/core/auth/index'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const actionSchema = z.enum(STEP_UP_ACTIONS)

const querySchema = z.object({
  sessionId: z.string().trim().min(1).max(200),
  action: z.string().trim().min(1).max(60),
})

const bodySchema = z.object({
  sessionId: z.string().trim().min(1).max(200),
  action: actionSchema,
  method: z.enum(['password', 'passkey', 'second-factor']),
  outcome: z.enum(['success', 'failure']),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { sessionId, action } = readQuery(req, querySchema)
  const decision = checkStepUp({ sessionId, action })
  return Response.json({ ...decision, windowMinutes: STEP_UP_MINUTES, actions: STEP_UP_ACTIONS })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  if (body.outcome === 'success') {
    const proof = recordStepUpProof(body)
    clearStepUpFailures({ sessionId: body.sessionId, action: body.action })
    return Response.json({
      decision: checkStepUp({ sessionId: body.sessionId, action: body.action }),
      proof,
    })
  }
  const failure = recordStepUpFailure({ sessionId: body.sessionId, action: body.action })
  return Response.json({
    decision: checkStepUp({ sessionId: body.sessionId, action: body.action }),
    failure,
  })
})
