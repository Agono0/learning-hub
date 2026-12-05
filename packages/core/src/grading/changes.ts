/**
 * Changing a grade after it was released (spec LMS-096). Pure rules: no I/O, no clock.
 * A regrade keeps the previous total, states the reason and the teacher, and the learner is told
 * that the earlier value was replaced. The fact of a regrade cannot be removed, even when the new
 * value equals the old one, and a certificate is never touched by a later regrade.
 */

export interface GradeChange {
  submissionId: number
  previousTotal: number
  newTotal: number
  reason: string
  actorId: string
  createdAt: number
}

export type RegradeError =
  { code: 'reason_required' } | { code: 'not_a_teacher' } | { code: 'bad_total'; total: number }

export type GradingRole = 'assigned_teacher' | 'publisher' | 'learner' | 'other'

export function canRegrade(role: GradingRole): boolean {
  return role === 'assigned_teacher' || role === 'publisher'
}

/** The history record, which keeps the earlier value whatever the new one is. */
export function changeRecord(input: {
  submissionId: number
  previousTotal: number
  newTotal: number
  reason: string
  actorId: string
  role: GradingRole
  pointsMax: number
  now: number
}): { ok: true; change: GradeChange } | { ok: false; error: RegradeError } {
  if (!canRegrade(input.role)) return { ok: false, error: { code: 'not_a_teacher' } }
  if (input.reason.trim().length === 0) return { ok: false, error: { code: 'reason_required' } }
  if (input.newTotal < 0 || input.newTotal > input.pointsMax) {
    return { ok: false, error: { code: 'bad_total', total: input.newTotal } }
  }
  return {
    ok: true,
    change: {
      submissionId: input.submissionId,
      previousTotal: input.previousTotal,
      newTotal: input.newTotal,
      reason: input.reason.trim(),
      actorId: input.actorId,
      createdAt: input.now,
    },
  }
}

/** What the learner is told, naming the new value and that the earlier one was replaced. */
export function changeNotice(change: GradeChange): string {
  return `Your grade changed from ${change.previousTotal} to ${change.newTotal}. The earlier value was replaced.`
}

/** A certificate issued before a regrade stays as it was, and the screen says so. */
export function certificateUnaffected(certificateIssued: boolean): string | null {
  return certificateIssued ? 'A certificate already issued is not changed by this regrade.' : null
}

/** One regrade request per assignment per learner. */
export function canRequestRegrade(existing: { state: string }[]): boolean {
  return existing.length === 0
}

export function requestRefusal(): string {
  return 'You can ask for a regrade once on each assignment.'
}
