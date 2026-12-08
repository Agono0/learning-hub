/**
 * The actor a world-economy row belongs to.
 *
 * The economy predates accounts: every ledger row was written under the literal `'default'`. On a
 * single-tenant install that is the owner's ledger. On a hosted one it was everybody's, so any member
 * could read the owner's balance, spend it, and refund its purchases. The repos no longer carry that id
 * as a default: every world read and write names its owner, and a surface with no request behind it
 * names `LOCAL_LEARNER` itself.
 *
 * Until the rows are migrated to actor-keyed ids, the owner keeps `'default'` and every other actor is
 * keyed by its own actor id. Every world route that names an actor calls this and must keep calling
 * it: `world/state`, `world/daily-goal`, `world/verify/review`, `world/verify/focus`, `world/market`,
 * `world/market/refund`, `world/settings` and `world/avatar`. The money ones are the six in the middle
 * of that list. A new route that hard-codes `'default'` reopens the same reach.
 *
 * Follow-up, deliberately not part of this change: migrate the `'default'` rows to the owner's actor
 * id and drop the special case. That is a ledger migration on a live table, with its own risk.
 */
import { getOwnerActorId } from '@learning-hub/db/repos/owner-auth'
import type { Principal } from '@learning-hub/core/auth/index'

/** The id the economy used before accounts existed; it is the owner's ledger. */
export const LEGACY_OWNER_ID = 'default'

/** The row owner for this caller: the legacy id for the owner, the actor's own id for everyone else. */
export function worldUserId(principal: Principal): string {
  return getOwnerActorId() === principal.actorId ? LEGACY_OWNER_ID : principal.actorId
}
