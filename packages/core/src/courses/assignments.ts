/**
 * An assignment and what it asks for (spec LMS-090). Pure rules: no I/O, no clock.
 * An assignment states what to hand in, how it is judged and when it is due before the learner
 * starts. Publishing needs a due date and a points maximum and the refusal names both. A draft is
 * invisible to a learner even through a direct link, and the maximum is locked once work exists.
 */

export const SUBMISSION_KINDS = ['text', 'file', 'files', 'project_stage'] as const
export type SubmissionKind = (typeof SUBMISSION_KINDS)[number]

/** The maximum is a whole number in this range, and it is not money (LMS-090 rule 6). */
export const POINTS_MIN = 1
export const POINTS_MAX = 1000

export type AssignmentState = 'draft' | 'published'

export function isSubmissionKind(value: string): value is SubmissionKind {
  return (SUBMISSION_KINDS as readonly string[]).includes(value)
}

export interface AssignmentDraft {
  title: string
  instructions: string
  /** Absolute time, so the display zone never changes when it is due. */
  dueAt: number | null
  /** The course zone, stated beside the learner's own time. */
  zone: string | null
  pointsMax: number | null
  submissionKind: string
  rubricId: string | null
  state: AssignmentState
}

export type PublishError =
  | { code: 'missing_fields'; missing: string[] }
  | { code: 'bad_points'; pointsMax: number }
  | { code: 'bad_kind'; kind: string }

/** Publishing needs a due date with its zone and a maximum, and the refusal names both. */
export function publishGuard(assignment: AssignmentDraft): PublishError | null {
  const missing: string[] = []
  if (assignment.dueAt === null || !assignment.zone) missing.push('due date')
  if (assignment.pointsMax === null) missing.push('points maximum')
  if (missing.length > 0) return { code: 'missing_fields', missing }
  const points = assignment.pointsMax as number
  if (!Number.isInteger(points) || points < POINTS_MIN || points > POINTS_MAX) {
    return { code: 'bad_points', pointsMax: points }
  }
  if (!isSubmissionKind(assignment.submissionKind)) {
    return { code: 'bad_kind', kind: assignment.submissionKind }
  }
  return null
}

/** The one line that says how the work will be judged, linking the rubric when one is attached. */
export function judgingBasis(assignment: { pointsMax: number; rubricId: string | null }): string {
  return assignment.rubricId
    ? `Marked out of ${assignment.pointsMax} against the rubric.`
    : `Marked out of ${assignment.pointsMax} against the instructions below.`
}

/** A learner sees a published assignment only; a draft stays invisible even through a direct link. */
export function learnerVisible(assignment: { state: AssignmentState }): boolean {
  return assignment.state === 'published'
}

export type AssignmentAccess = { open: true } | { open: false; reason: 'draft' | 'not_enrolled' }

/**
 * Whether a learner may read an assignment and hand work in for it. Two things are needed and
 * neither is enough alone: the assignment is published, and the learner is enrolled in the course
 * that set it. A course id is public (the catalogue lists it) and so is an assignment id in a link,
 * so publication alone answers "is this finished" while enrolment answers "is this yours". A list
 * that skips the second puts a hand-in button on somebody else's course.
 */
export function assignmentAccess(input: {
  state: AssignmentState
  enrolled: boolean
}): AssignmentAccess {
  if (!learnerVisible(input)) return { open: false, reason: 'draft' }
  if (!input.enrolled) return { open: false, reason: 'not_enrolled' }
  return { open: true }
}

export type EditDecision =
  { ok: true } | { ok: false; error: { code: 'points_locked'; pointsMax: number } }

/** Instructions stay editable; the maximum is locked once a submission exists, and the screen says why. */
export function checkEdit(
  patch: { pointsMax?: number },
  submissionCount: number,
  current: { pointsMax: number },
): EditDecision {
  if (
    patch.pointsMax !== undefined &&
    patch.pointsMax !== current.pointsMax &&
    submissionCount > 0
  ) {
    return { ok: false, error: { code: 'points_locked', pointsMax: current.pointsMax } }
  }
  return { ok: true }
}

/** The sentence the authoring screen shows when the maximum is locked. */
export function editRefusal(submissionCount: number): string {
  return `The maximum cannot change after the first submission: ${submissionCount} submitted already.`
}

/**
 * The instant in `zone`, written for a reader of `locale`. The locale is the reader's, not a fixed
 * one: an Arabic learner reading a due time in Latin digits and English month names is reading a
 * date the app never formatted for them.
 */
function formatIn(zone: string, at: number, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: zone,
  }).format(new Date(at))
}

/** The due time in the learner's zone, with the course zone stated beside it. */
export function dueStatement(
  dueAt: number,
  courseZone: string,
  learnerZone: string,
  locale: string,
): string {
  return `Due ${formatIn(learnerZone, dueAt, locale)} your time, ${formatIn(courseZone, dueAt, locale)} course time (${courseZone}).`
}
