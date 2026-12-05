/**
 * Resubmission and which version counts (spec LMS-093). Pure rules: no I/O, no clock.
 * Every submission is kept as its own numbered version with its own time and receipt. The graded
 * version is the latest unless a teacher marked an earlier one, and that choice is shown to the
 * learner. A resubmission after a grade needs a recorded reopen.
 */

export interface SubmissionVersion {
  id: number
  versionNo: number
  submittedAt: number
  graded: boolean
  reference: string
}

/** Versions are numbered from one, in the order they arrived. */
export function nextVersionNo(versions: SubmissionVersion[]): number {
  return versions.reduce((max, version) => Math.max(max, version.versionNo), 0) + 1
}

/** The version being graded: the marked one, otherwise the latest to arrive. */
export function gradedVersionId(versions: SubmissionVersion[]): number | null {
  const marked = versions.find((version) => version.graded)
  if (marked) return marked.id
  if (versions.length === 0) return null
  return versions.reduce((latest, version) =>
    version.submittedAt > latest.submittedAt ? version : latest,
  ).id
}

export type ResubmitDecision =
  | { ok: true; versionNo: number }
  | { ok: false; reason: 'not_allowed' | 'limit_reached' | 'grade_closed' }

/** Whether another version is allowed, and the number it will carry. */
export function canResubmit(input: {
  allowed: boolean
  max: number
  versions: SubmissionVersion[]
  /** True when a grade exists on any version. */
  graded: boolean
  reopenedAt: number | null
}): ResubmitDecision {
  if (!input.allowed) return { ok: false, reason: 'not_allowed' }
  if (input.graded && input.reopenedAt === null) return { ok: false, reason: 'grade_closed' }
  // A recorded reopen is the teacher's decision to take another version, whatever the limit was.
  if (input.graded && input.reopenedAt !== null) {
    return { ok: true, versionNo: nextVersionNo(input.versions) }
  }
  const resubmissionsUsed = Math.max(0, input.versions.length - 1)
  if (resubmissionsUsed >= input.max) return { ok: false, reason: 'limit_reached' }
  return { ok: true, versionNo: nextVersionNo(input.versions) }
}

/** The label the learner reads in the version list. */
export function versionLabel(version: SubmissionVersion, gradedId: number | null): string {
  const graded = version.id === gradedId ? ' (graded)' : ''
  return `Version ${version.versionNo}, ${new Date(version.submittedAt).toISOString()}${graded}`
}

/** The sentence the assignment page states about resubmission before the learner starts. */
export function resubmissionStatement(allowed: boolean, max: number): string {
  if (!allowed) return 'This assignment takes one submission and no resubmission.'
  return max === 1
    ? 'You can hand this in once more if you need to.'
    : `You can hand this in up to ${max} more times.`
}
