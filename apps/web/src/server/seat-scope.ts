/**
 * One seat's scope, in one place (#6794).
 *
 * `lib/auth.ts` refuses every non-owner session with `403 not_owner` unless the route opts in with
 * `allowMember: true`, and a route that opts in has to answer one question: whose rows is this
 * member acting on? There are two answers and they are not interchangeable.
 *
 *   - the workspace's rows, which is the owner's answer, and
 *   - the seat's own rows, which is what a member owns and what the owner does not give up by
 *     sharing a workspace.
 *
 * `seatScope` is the one place that decides which. It answers a value rather than a boolean on
 * purpose: a route that reads the scope has to name the kind it handles, so a study route cannot
 * quietly keep a workspace-wide view for a member without saying so in the code.
 *
 * What this helper does not do is make the study spine per-seat. `cards` carries the scheduling
 * state (`due`, `state`, `reps`), so a review by any seat still moves the queue for every seat in
 * the workspace; the per-learner card state row is what changes that. Until it lands, a route that
 * takes its scope from here is saying "this row is whose", not "this queue is whose".
 */
import type { Principal } from '@learning-hub/core/auth/index'

export type SeatScope =
  | { readonly kind: 'workspace'; readonly workspaceId: string | null }
  | { readonly kind: 'actor'; readonly actorId: string }

/**
 * The seat the caller holds. The test is `lib/auth.ts`'s own - a session that is not the owner's is
 * a member's - kept in one place so a route cannot invent a third answer. An API key is not a seat:
 * it acts for the install, so it keeps the workspace scope it always had, and what a key may do is
 * bounded by its own scopes (`requireKeyHolds`) rather than by this.
 */
export function seatScope(principal: Principal): SeatScope {
  if (principal.via === 'session' && !principal.isOwner) {
    return { kind: 'actor', actorId: principal.actorId }
  }
  return { kind: 'workspace', workspaceId: principal.workspaceId }
}

/**
 * Who a row written now belongs to. Always the actor, owner or member: a review row records who
 * graded, so the owner's own grades are attributable too, which is what a per-learner state row
 * will need to read them back.
 */
export function seatActor(principal: Principal): string {
  return principal.actorId
}

/**
 * The seat as the row layer takes it, for an action that reaches back into rows already written.
 * `workspace` means the whole workspace's history is this seat's to act on - the owner's answer, and
 * the answer for the rows written before they carried an actor at all. `actor` means only the rows
 * this seat wrote are.
 */
export function undoSeat(principal: Principal): {
  readonly kind: 'workspace' | 'actor'
  readonly actorId: string
} {
  return { kind: seatScope(principal).kind, actorId: principal.actorId }
}
