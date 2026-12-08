/**
 * Step-up proofs (PRM-351 to PRM-353).
 *
 * GET /api/auth/step-up?sessionId=&action= — whether this action may go ahead right now, with the
 * minutes left on a fresh proof or the lock still running, and whether this account has a password
 * to prove with at all. The dialog calls it before showing a field, so a person is never asked to
 * type a password for an action that is already proven.
 *
 * POST /api/auth/step-up — check the password and, when it matches, record a five minute proof for
 * that one action (#8506, #3127). The proof is the fact the money gate reads later, so it is written
 * only after `verifyPassword` has actually compared the typed password against the scrypt hash on
 * file, and only for the caller's own session. The body used to carry an `outcome` the caller chose
 * and this route stored whichever row that string named, so a client that sent 'success' armed a
 * proof with no proof attempted; that field is gone and the password replaced it.
 *
 * Refusals, each a code a screen can say:
 * - `stepup.password_required` (422) — the body carried no password.
 * - `stepup.password_not_set` (409) — this account has no password yet, with the CLI command that
 *   sets one in the detail. A person on a fresh install lands here once.
 * - `stepup.locked` (423) — three wrong passwords inside ten minutes locked this action for thirty.
 *   The lock is about the action, never the session, so everything else keeps working.
 * - `stepup.wrong_password` (403) — the password did not match, and this attempt counted.
 */
import { z } from 'zod'
import {
  clearStepUpFailures,
  checkStepUp,
  recordStepUpFailure,
  recordStepUpProof,
} from '@learning-hub/db/repos/step-up'
import { hasPassword, verifyPassword } from '@learning-hub/db/repos/auth-password'
import { STEP_UP_ACTIONS, STEP_UP_MINUTES } from '@learning-hub/core/auth/index'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionOwner } from '@/server/session-claim'

export const access = { public: false, scope: 'actor' } as const

/** The CLI command that sets or resets the password. Named in the refusal so a screen can print it. */
export const PASSWORD_SETUP_COMMAND = 'learning-hub auth password'

const actionSchema = z.enum(STEP_UP_ACTIONS)

const querySchema = z.object({
  sessionId: z.string().trim().min(1).max(200),
  action: z.string().trim().min(1).max(60),
})

const bodySchema = z.object({
  sessionId: z.string().trim().min(1).max(200),
  action: actionSchema,
  /** Optional in the shape, required in practice: an absent password gets its own refusal below, so
   *  a caller that omits it is told what to do rather than told the body was malformed. */
  password: z.string().max(400).optional(),
  /** Accepted and ignored: the only method this route can verify is the password. Kept so a client
   *  built against the old shape gets an answer rather than a 422. */
  method: z.enum(['password', 'passkey', 'second-factor']).optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  // A session is what this route acts on, and a key has none: no catalog capability stands for
  // session management, so the gate is the credential itself, the same refusal audit retention uses.
  if (principal.via === 'api_key')
    throw new ApiError(403, 'Not allowed', undefined, 'session_required')
  const { sessionId, action } = readQuery(req, querySchema)
  const session = requireSessionOwner(principal, sessionId)
  const decision = checkStepUp({ sessionId, action })
  return Response.json({
    ...decision,
    windowMinutes: STEP_UP_MINUTES,
    actions: STEP_UP_ACTIONS,
    // The account's own state, not the session's: a password set on this device is what any of its
    // sessions can prove with. An unknown session id answers for the caller's own account, which is
    // the same row the POST would check.
    passwordSet: hasPassword(session?.actorId ?? principal.actorId),
  })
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
  const session = requireSessionOwner(principal, body.sessionId)
  if (!body.password)
    throw new ApiError(
      422,
      'A password is needed to prove it is you',
      { action: body.action, howToSet: PASSWORD_SETUP_COMMAND },
      'stepup.password_required',
    )
  // The lock is read before the password is, so a locked action does not spend an attempt and the
  // answer is the same however many times it is asked.
  const before = checkStepUp({ sessionId: body.sessionId, action: body.action })
  if (before.reason === 'locked')
    throw new ApiError(
      423,
      'This action is locked for now',
      { action: body.action, lockedUntil: before.lockedUntil, attemptsLeft: 0 },
      'stepup.locked',
    )
  const actorId = session?.actorId ?? principal.actorId
  const verified = verifyPassword({ actorId, password: body.password })
  if (!verified.ok && verified.reason === 'no_password')
    throw new ApiError(
      409,
      'No password is set on this account yet, so nothing can be proved',
      { action: body.action, howToSet: PASSWORD_SETUP_COMMAND },
      'stepup.password_not_set',
    )
  if (!verified.ok) {
    // A wrong password counts. Three inside ten minutes lock the action, which is the rule the
    // module already held; this is the call that finally feeds it a real failure.
    const after = recordStepUpFailure({ sessionId: body.sessionId, action: body.action })
    throw new ApiError(
      after.lockedUntil ? 423 : 403,
      after.lockedUntil
        ? 'This action is locked for now'
        : 'That password is not the one on file',
      {
        action: body.action,
        attemptsLeft: after.attemptsLeft,
        lockedUntil: after.lockedUntil,
      },
      after.lockedUntil ? 'stepup.locked' : 'stepup.wrong_password',
    )
  }
  // Success clears the failures for this action only: a slip on a settlement should not count
  // against a subscription change.
  clearStepUpFailures({ sessionId: body.sessionId, action: body.action })
  recordStepUpProof({ sessionId: body.sessionId, action: body.action, method: 'password' })
  const decision = checkStepUp({ sessionId: body.sessionId, action: body.action })
  return Response.json({
    ...decision,
    windowMinutes: STEP_UP_MINUTES,
    actions: STEP_UP_ACTIONS,
    passwordSet: true,
  })
})
