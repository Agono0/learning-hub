/**
 * An extension on one assignment (spec LMS-168, and the completion link in LMS-172). An extension
 * is one learner and one assignment: every other learner's due time is untouched. It carries a
 * reason code from a fixed list and an optional internal note, it cannot move a deadline into the
 * past, and one that reaches past the course end date is flagged as affecting completion.
 */
export const EXTENSION_REASONS = [
  'illness',
  'family',
  'technical',
  'approved_request',
  'other',
] as const

export type ExtensionReason = (typeof EXTENSION_REASONS)[number]

export const MAX_EXTENSION_NOTE = 500

export interface AssignmentDeadline {
  assignmentId: number
  /** The course due time in epoch milliseconds, or null when the assignment is not published. */
  dueAt: number | null
  /** The course's own end date in epoch milliseconds, when the course states one. */
  courseEndsAt: number | null
}

export interface Extension {
  id: string
  assignmentId: number
  userId: string
  dueAt: number
  reason: ExtensionReason
  note: string
  grantedBy: string
  grantedAt: number
  withdrawnAt: number | null
}

export type ExtensionError =
  | { code: 'reason_required' }
  | { code: 'note_too_long' }
  | { code: 'past_time' }
  | { code: 'past_course_end'; courseEndsAt: number }
  | { code: 'not_later'; dueAt: number | null }
  | { code: 'already_withdrawn' }

export function isExtensionReason(value: unknown): value is ExtensionReason {
  return typeof value === 'string' && (EXTENSION_REASONS as readonly string[]).includes(value)
}

/**
 * The rules in one place. A reason code is required, the new time is in the future, it is later than
 * the course due time, and it does not pass the course end date.
 */
export function validateExtension(input: {
  deadline: AssignmentDeadline
  dueAt: number
  reason: string
  note?: string
  now: number
}): ExtensionError | null {
  if (!isExtensionReason(input.reason)) return { code: 'reason_required' }
  if ((input.note ?? '').length > MAX_EXTENSION_NOTE) return { code: 'note_too_long' }
  if (!Number.isFinite(input.dueAt) || input.dueAt <= input.now) return { code: 'past_time' }
  const { courseEndsAt, dueAt } = input.deadline
  if (courseEndsAt !== null && input.dueAt > courseEndsAt) {
    return { code: 'past_course_end', courseEndsAt }
  }
  if (dueAt !== null && input.dueAt <= dueAt) return { code: 'not_later', dueAt }
  return null
}

/** A live extension is one that was not withdrawn. */
export function isLive(extension: Extension): boolean {
  return extension.withdrawnAt === null
}

/** The learner's own due time: the latest live extension, otherwise the course due time. */
export function learnerDueAt(
  deadline: AssignmentDeadline,
  extensions: Extension[],
  userId: string,
): number | null {
  const live = extensions.filter((extension) => extension.userId === userId && isLive(extension))
  if (live.length === 0) return deadline.dueAt
  const base = deadline.dueAt ?? Number.NEGATIVE_INFINITY
  return live.reduce((latest, extension) => Math.max(latest, extension.dueAt), base)
}

/**
 * Every learner's due time for one assignment. An extension for one learner leaves the other
 * entries identical, which is what the test compares.
 */
export function dueTimesFor(
  deadline: AssignmentDeadline,
  extensions: Extension[],
  userIds: string[],
): Record<string, number | null> {
  const out: Record<string, number | null> = {}
  for (const userId of userIds) out[userId] = learnerDueAt(deadline, extensions, userId)
  return out
}

/** Withdrawing restores the course due time and keeps the record. */
export function withdraw(extension: Extension, at: number): Extension {
  return { ...extension, withdrawnAt: at }
}

/**
 * An extension that lets work in after the course end date changes whether the learner can
 * complete, so it is flagged when granted and the audit decides, not the grant.
 */
export function extensionAffectsCompletion(
  deadline: AssignmentDeadline,
  extension: Extension,
): boolean {
  if (!isLive(extension)) return false
  return deadline.courseEndsAt !== null && extension.dueAt > deadline.courseEndsAt
}

/** The reason code is shown as a translated label, never as its raw key. */
export function reasonLabelKey(reason: ExtensionReason): string {
  return `l9.ext.reason.${reason}`
}
