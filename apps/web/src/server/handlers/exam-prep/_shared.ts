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
import { examWorkspace } from '../exam-profiles/_shared'

/** The exam date this id names in the caller's workspace, or null when it names one they cannot see. */
export function examInWorkspace(examId: number, principal: Principal) {
  return examDatesRepo.getExamDate(examId, { workspaceId: examWorkspace(principal) })
}
