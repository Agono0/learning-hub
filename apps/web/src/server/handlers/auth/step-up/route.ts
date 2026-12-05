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
import { requireSessionOwner } from '@/server/session-claim'

const actionSchema = z.enum(STEP_UP_ACTIONS)

const querySchema = z.object({
  sessionId: z.string().trim().min(1).max(200),
  // The same enum the body uses: a query that names an action the POST would refuse is a
  // different answer for the same question.
  action: actionSchema,
})

const bodySchema = z.object({
  sessionId: z.string().trim().min(1).max(200),
  action: actionSchema,
  method: z.enum(['password', 'passkey', 'second-factor']),
  outcome: z.enum(['success', 'failure']),
  /** What the person actually supplied. Absent means nothing was entered. */
  credential: z.string().trim().max(400).optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const { sessionId, action } = readQuery(req, querySchema)
  requireSessionOwner(principal, sessionId)
  const decision = checkStepUp({ sessionId, action })
  return Response.json({ ...decision, windowMinutes: STEP_UP_MINUTES, actions: STEP_UP_ACTIONS })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  // A proof is a security fact the gate reads later: it is recorded for the caller's own session
  // only, so one caller cannot arm it for another.
  requireSessionOwner(principal, body.sessionId)
  if (body.outcome === 'success') {
    const proof = recordStepUpProof(body)
    // The failure counter is only cleared by a success that carried something: an empty box
    // claiming success must not wipe the attempts that lead to the lock.
    if (body.credential) {
      clearStepUpFailures({ sessionId: body.sessionId, action: body.action })
    }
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
