/**
 * The exam a request names, read in the caller's workspace (#2421).
 *
 * The exam-prep routes take an `examId` from the request - the body on the writes, the query on the
 * plan's read and discard - and plan, accept, save, regenerate or discard work against it. The id
 * alone selected the exam row, so a caller could plan, accept or discard another workspace's exam.
 * An exam date carries the workspace that owns it, so the guard is a scoped read of that row, and
 * the route answers the same "exam not found" a missing id gets.
 *
 * The rows these routes write - acceptances, saved plans, versions, planned blocks - carry a
 * `workspace_id` column that nothing fills today, so they inherit the exam's scope through this
 * guard rather than a predicate of their own. That writer gap is recorded in the body-id ratchet;
 * scoping those tables is the step that closes it, not something a route can invent.
 */
import * as examDatesRepo from '@learning-hub/db/repos/exam-dates'
import type { Principal } from '@learning-hub/core/auth/index'
import { seatActor, seatScope } from '@/server/seat-scope'
import { examWorkspace } from '../exam-profiles/_shared'

/**
 * Whose exam a request may read (#7089): the workspace the seat names, plus the seat itself.
 *
 * An exam date is a learner's own schedule, and a personal one carries no workspace, so ownership of
 * its course is what makes it theirs. Both halves of the rule live in `getExamDate`; this only says
 * what to pass it, so the guard and the reads below it cannot drift apart.
 */
export function examScope(principal: Principal) {
  return { workspaceId: examWorkspace(principal), actorId: principal.actorId }
}

/** The exam date this id names, or null when it names one the caller cannot see. */
export function examInWorkspace(examId: number, principal: Principal) {
  return examDatesRepo.getExamDate(examId, examScope(principal))
}

/**
 * Whose saved plan a request reads or writes (#8213).
 *
 * A member session names its own seat; the install's own session, and an API key acting for it, name
 * no seat, which is the row the install already has and the only row a one-seat install writes. Taken
 * from the principal and never from the request, so a caller cannot read or replace another member's
 * plan by naming them - the exam id comes from the request, the seat does not.
 */
export function planSeat(principal: Principal): { learnerId: string | null } {
  return { learnerId: seatScope(principal).kind === 'actor' ? seatActor(principal) : null }
}
