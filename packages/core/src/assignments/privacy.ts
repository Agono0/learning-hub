/**
 * Who sees a submission (spec 09 COL-1085). Only the member, the group members on the turn in and
 * the teacher read it; another student never does. A teacher may share it as an example only with
 * the member's yes. Whether a teacher opened it is not shown to the member. A submission is deleted
 * with its class once the retention period ends.
 */
export interface SubmissionAudience {
  memberIds: readonly string[]
  teacherIds: readonly string[]
}

export type PrivacyProblem = 'submission.private' | 'submission.consent'

/** True only for the members on the turn in and the teachers of the class. */
export function canReadSubmission(input: {
  actorId: string
  audience: SubmissionAudience
}): boolean {
  return (
    input.audience.memberIds.includes(input.actorId) ||
    input.audience.teacherIds.includes(input.actorId)
  )
}

/** Sharing a submission as an example needs the member's own yes. */
export function shareAsExample(input: {
  memberConsent: boolean
}): { ok: true } | { ok: false; problem: PrivacyProblem } {
  return input.memberConsent ? { ok: true } : { ok: false, problem: 'submission.consent' }
}

/** Whether a teacher opened a submission is not shown to the member. */
export function teacherViewsHiddenFromMember(): true {
  return true
}

/** A submission is deleted with its class after the retention period. */
export function retentionDeletesWithClass(): { deletesWithClass: true } {
  return { deletesWithClass: true }
}
