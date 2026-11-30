/**
 * What a learner keeps after a course (spec LMS-200). Pure rules for the retention window and
 * the single warning before it ends. The deletion job and the course page both call
 * `retentionState`, so the stated window and the deleted window come from one configuration.
 */

export interface RetentionConfig {
  /** Days a learner's own record stays readable after the course ends, retires or they withdraw. */
  windowDays: number
  /** Days before the end when the one warning is due. */
  warnDaysBefore: number
}

export const DEFAULT_RETENTION: RetentionConfig = { windowDays: 365, warnDaysBefore: 30 }

export type RecordEndReason = 'course_ended' | 'course_retired' | 'withdrawn'

export interface RecordAccessInput {
  /** Epoch milliseconds when access ended, or null while the learner still has course access. */
  accessEndedAt: number | null
  reason?: RecordEndReason
  /** Epoch milliseconds when the warning was sent, or null if it was not. */
  warnedAt: number | null
  now: number
}

export type RetentionState =
  | { phase: 'active' }
  | { phase: 'readable'; expiresAt: number; daysLeft: number; warnNow: boolean }
  | { phase: 'expired'; expiresAt: number }

const DAY = 86_400_000

export function retentionExpiry(accessEndedAt: number, config: RetentionConfig): number {
  return accessEndedAt + config.windowDays * DAY
}

/** Where a learner's own record stands. Own work stays readable inside the window. */
export function retentionState(
  input: RecordAccessInput,
  config: RetentionConfig = DEFAULT_RETENTION,
): RetentionState {
  if (input.accessEndedAt === null) return { phase: 'active' }
  const expiresAt = retentionExpiry(input.accessEndedAt, config)
  if (input.now >= expiresAt) return { phase: 'expired', expiresAt }
  const daysLeft = Math.ceil((expiresAt - input.now) / DAY)
  const warnNow = input.warnedAt === null && daysLeft <= config.warnDaysBefore
  return { phase: 'readable', expiresAt, daysLeft, warnNow }
}

/** The sentence stated on the course page, generated from the same configuration. */
export function windowStatement(config: RetentionConfig = DEFAULT_RETENTION): string {
  return `Your own work and feedback stay readable for ${config.windowDays} days after the course ends.`
}

/** A teacher deleting a submission hides it from the course view but not from the learner's copy. */
export function afterTeacherDelete(state: { inCourseView: boolean; inLearnerRecord: boolean }): {
  inCourseView: boolean
  inLearnerRecord: boolean
} {
  return { inCourseView: false, inLearnerRecord: state.inLearnerRecord }
}

/** True when the job may delete a learner's record: only after the window has ended. */
export function mayDeleteRecord(
  input: RecordAccessInput,
  config: RetentionConfig = DEFAULT_RETENTION,
): boolean {
  return retentionState(input, config).phase === 'expired'
}
