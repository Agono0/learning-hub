/**
 * Withdraw and reopen (spec 09 COL-1083). A member can take a turn in back until the teacher opens
 * it. A teacher can reopen at any time, which keeps the old copy as history and lets a fresh turn
 * in replace it. A withdrawn page is not shown to the teacher, and the withdraw is logged with the
 * time the server set.
 */
export type SubmissionState = 'turned_in' | 'withdrawn'

export interface SubmissionTiming {
  state: SubmissionState
  /** When the teacher first opened the submission; null until then. */
  openedAtMs: number | null
  withdrawnAtMs: number | null
}

/** A member withdraws until the teacher opens the submission. */
export function canWithdraw(submission: SubmissionTiming): boolean {
  return submission.state === 'turned_in' && submission.openedAtMs === null
}

/** A teacher reopens at any time, opened or not, graded or not. */
export function canReopen(): true {
  return true
}

/** Reopening keeps the earlier copy, so the history shows what was handed in first. */
export function reopenKeepsHistory(): { keepsCopy: true } {
  return { keepsCopy: true }
}

export function withdrawLog(input: { actorId: string; nowMs: number }): {
  kind: 'submission.withdrawn'
  actorId: string
  atMs: number
} {
  return { kind: 'submission.withdrawn', actorId: input.actorId, atMs: input.nowMs }
}

/** The teacher never sees a withdrawn page. */
export function visibleToTeacher(submission: SubmissionTiming): boolean {
  return submission.state === 'turned_in'
}
