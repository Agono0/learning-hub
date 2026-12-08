/**
 * A money write needs a fresh proof of identity in front of it (PRM-351, B3).
 *
 * The proof is keyed by session and by action, so `billing.settle` cannot authorize a
 * `billing.reverse`, and a proof one session holds cannot be spent from another. The session
 * therefore comes from the verified request - `principal.sessionId`, which the resolver builds from
 * the session cookie and never from a body field - and not from anything the caller names. A body
 * field would let a caller arm the gate with a fact it does not hold, which is the shape
 * `session-claim.ts` already refuses for the step-up route itself.
 *
 * A key has no session and so cannot carry a proof, and neither can an in-process caller: a proof
 * is about a person being present, which neither of those is. That refusal is the one
 * `/api/auth/step-up` gives a key, and it is deliberate.
 *
 * The refusal carries the gate's own answer - which of `no_proof`, `stale_proof` or `locked` it is,
 * the minutes left on a lock, and the attempts still allowed - so a screen can say which of the
 * three happened instead of a flat "not allowed". `verification` rides along because nothing in
 * this tree can verify a credential yet (#3127): the write is refused, and the screen can say why
 * the proof it asks for cannot be produced.
 *
 * SERVER-only, like ./session-claim.
 */
import { checkStepUp } from '@learning-hub/db/repos/step-up'
import {
  STEP_UP_VERIFICATION_UNAVAILABLE,
  type Principal,
  type StepUpAction,
} from '@learning-hub/core/auth/index'
import { ApiError } from '@/lib/api'

/** Refuse a money write that has no fresh proof for `action`. Returns when the proof stands. */
export function requireStepUp(principal: Principal, action: StepUpAction): void {
  if (principal.sessionId === undefined) {
    throw new ApiError(
      403,
      'This action needs a proof of identity, and only a signed-in session can give one',
      { action },
      'stepup.session_required',
    )
  }
  const decision = checkStepUp({ sessionId: principal.sessionId, action })
  if (decision.allowed) return
  throw new ApiError(
    403,
    'A fresh proof of identity is required for this action',
    {
      action,
      reason: decision.reason,
      minutesLeft: decision.minutesLeft,
      lockedUntil: decision.lockedUntil,
      attemptsLeft: decision.attemptsLeft,
      verification: STEP_UP_VERIFICATION_UNAVAILABLE,
    },
    'stepup.required',
  )
}
