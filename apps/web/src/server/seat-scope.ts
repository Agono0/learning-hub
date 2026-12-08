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

/**
 * The seat a planner or exam-prep row belongs to (#8209, #8212, #8213).
 *
 * `null` is the install's own seat: the owner's session, and an API key acting for it, own the rows
 * that were written before these tables carried a learner at all. A member session names its own
 * actor id. Same test as `seatScope`, kept here so a route cannot invent a third answer.
 */
export function seatLearner(principal: Principal): { learnerId: string | null } {
  return { learnerId: seatScope(principal).kind === 'actor' ? seatActor(principal) : null }
}

/**
 * The seat a planned block belongs to, in the shape the planner repo takes (#8209).
 *
 * The install's own session, and an API key acting for it, name no learner: those are the rows written
 * before `planned_blocks` carried a seat, and the rows a one-seat install keeps writing. A member
 * session names its own actor id and the workspace the principal holds - both from the principal,
 * never from the request, so a caller cannot read or move another seat's block by naming it.
 */
export function blockSeat(principal: Principal): {
  learnerId: string | null
  workspaceId: string | null
} {
  return {
    learnerId: seatScope(principal).kind === 'actor' ? seatActor(principal) : null,
    workspaceId: principal.workspaceId,
  }
}

/**
 * The person a personal-activity row belongs to (#8244).
 *
 * `actorId` is always known, owner or member. `includeUnowned` says whether the read also answers for
 * rows written before those tables carried an actor: the install's own session does, because on a
 * one-seat install those rows are its own history; a member's session does not, because a row that
 * cannot say whose it is must not be shown as theirs.
 */
export function ownerSeat(principal: Principal): { actorId: string; includeUnowned: boolean } {
  return {
    actorId: principal.actorId,
    includeUnowned: seatScope(principal).kind === 'workspace',
  }
}
