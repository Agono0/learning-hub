/**
 * A `sessionId` that arrives in a request body or query is a CLAIM, and the rule is the one
 * `assertClaim` already states for an identity field: it is acted on only when the row it names
 * belongs to the verified principal.
 *
 * The session routes that take an `actorId` bind it that way (`revoke`, `revoke-others`,
 * `persistent`, the session list). The routes that take a `sessionId` instead - the step-up proofs
 * and the region report - were acting on whatever id they were handed, so a signed-in caller could
 * arm a step-up proof, move the idle clock and write a location into a session it does not hold.
 * The proof and the region are the two facts the step-up gate and the unfamiliar-location challenge
 * read, so the row's owner is checked here before either is written.
 *
 * An id that matches no row keeps the answer it had: there is nothing to act on, and answering
 * "not found" instead would make the route a probe for which session ids exist.
 *
 * SERVER-only, like ./curriculum-identity.
 */
import { getSession } from '@learning-hub/db/repos/auth-sessions'
import type { Principal } from '@learning-hub/core/auth/index'
import { assertClaim } from '@/lib/auth'

/**
 * The session this id names, or null when no row has it. Throws 403 `actor_mismatch` when the row
 * exists under another actor - the same code the claim checks already use.
 */
export function requireSessionOwner(principal: Principal, sessionId: string) {
  const session = getSession(sessionId)
  if (!session) return null
  assertClaim(principal, session.actorId, { required: true })
  return session
}
