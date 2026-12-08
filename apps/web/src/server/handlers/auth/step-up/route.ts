/**
 * Step-up proofs (PRM-351 to PRM-353).
 *
 * GET /api/auth/step-up?sessionId=&action= — whether this action may go ahead right now, with the
 * minutes left on a fresh proof or the lock still running. The dialog calls it before showing a
 * field, so a person is never asked to type a password for an action that is already proven.
 *
 * POST /api/auth/step-up — refused until a credential can be verified. No proof is stored and no
 * attempt is counted; the reply carries STEP_UP_VERIFICATION_UNAVAILABLE and the reason. The
 * comment on the handler says why the route cannot record a proof yet.
 */
import { z } from 'zod'
import { checkStepUp } from '@learning-hub/db/repos/step-up'
import {
  STEP_UP_ACTIONS,
  STEP_UP_MINUTES,
  STEP_UP_VERIFICATION_UNAVAILABLE,
} from '@learning-hub/core/auth/index'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionOwner } from '@/server/session-claim'

export const access = { public: false, scope: 'actor' } as const

const actionSchema = z.enum(STEP_UP_ACTIONS)

const querySchema = z.object({
  sessionId: z.string().trim().min(1).max(200),
  action: z.string().trim().min(1).max(60),
})

const bodySchema = z.object({
  sessionId: z.string().trim().min(1).max(200),
  action: actionSchema,
  method: z.enum(['password', 'passkey', 'second-factor']),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  // A session is what this route acts on, and a key has none: no catalog capability stands for
  // session management, so the gate is the credential itself, the same refusal audit retention uses.
  if (principal.via === 'api_key')
    throw new ApiError(403, 'Not allowed', undefined, 'session_required')
  const { sessionId, action } = readQuery(req, querySchema)
  requireSessionOwner(principal, sessionId)
  const decision = checkStepUp({ sessionId, action })
  return Response.json({ ...decision, windowMinutes: STEP_UP_MINUTES, actions: STEP_UP_ACTIONS })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  // A session is what this route acts on, and a key has none: no catalog capability stands for
  // session management, so the gate is the credential itself, the same refusal audit retention uses.
  if (principal.via === 'api_key')
    throw new ApiError(403, 'Not allowed', undefined, 'session_required')
  const body = await readJson(req, bodySchema)
  // A proof is a security fact the gate reads later: it is recorded for the caller's own session
  // only, so one caller cannot arm it for another.
  requireSessionOwner(principal, body.sessionId)
  // Nothing here can check a credential, so nothing is written. The body used to carry an `outcome`
  // the caller chose, and this route stored whichever row that string named: a client that sent
  // 'success' armed a five minute proof for a money action with no proof attempted, and a client
  // that sent 'failure' burned one of the three attempts that lock the action. Recording a proof
  // needs a check that can fail - a stored password hash, a passkey assertion verified against a
  // stored key, or a second-factor secret the server holds - and this repo has none of the three.
  // So the route refuses before it writes anything, in a code the screens match: refusing a billing
  // write is correct, and accepting a string the client wrote is not.
  throw new ApiError(
    501,
    'A step-up proof cannot be verified yet, so nothing was recorded',
    { reason: 'verification_unavailable', action: body.action, method: body.method },
    STEP_UP_VERIFICATION_UNAVAILABLE,
  )
})
