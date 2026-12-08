/**
 * The actor a world-economy row belongs to.
 *
 * The economy predates accounts: every ledger row was written under the literal `'default'`. On a
 * single-tenant install that is the owner's ledger. On a hosted one it was everybody's, so any member
 * could read the owner's balance, spend it, and refund its purchases. The repos no longer carry that id
 * as a default: every world read and write names its owner, and a surface with no request behind it
 * names `LOCAL_LEARNER` itself.
 *
 * This is now a one-way compatibility shim, not an identity. It still answers `'default'` for the
 * owner, because the tables that are not the ledger - avatars, forest plots, arena runs, the journal
 * and world settings - still key the owner by that string, and their rows cannot be re-keyed without
 * unioning every read of them. The ledger stopped consuming it as an identity: the repositories map it
 * forward to the owner's actor id when they write a row (`ledgerWriteId`) and read both ids
 * (`ledgerIdsFor`), so the bucket is closed and no longer grows.
 *
 * Every world route that names an actor calls this and must keep calling it: `world/state`,
 * `world/daily-goal`, `world/verify/review`, `world/verify/focus`, `world/market`,
 * `world/market/refund`, `world/settings` and `world/avatar`. The money ones are the six in the middle
 * of that list. A new route that hard-codes `'default'` reopens the same reach.
 *
 * Follow-up, deliberately not part of this change: the non-ledger tables. The risk that made the
 * ledger different is not attribution, it is arithmetic - `computeLedgerSignature` hashes `userId` into
 * every row's signature and `balanceAfter` is a running total per id, so a re-keyed ledger row breaks
 * its own link and the balance of every row after it. Nothing outside the ledger carries that
 * constraint, which is why the ledger is the table that needed the union and the one that got it.
 */
import { getOwnerActorId } from '@learning-hub/db/repos/owner-auth'
import type { Principal } from '@learning-hub/core/auth/index'

/** The id the economy used before accounts existed; it is the owner's ledger. */
export const LEGACY_OWNER_ID = 'default'

/** The row owner for this caller: the legacy id for the owner, the actor's own id for everyone else. */
export function worldUserId(principal: Principal): string {
  return getOwnerActorId() === principal.actorId ? LEGACY_OWNER_ID : principal.actorId
}
