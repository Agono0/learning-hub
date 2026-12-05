/**
 * Enrolment and who may open a course (spec LMS-083). Pure rules: no I/O, no clock.
 * The course page states the enrolment rule before the learner acts, enrolment is open, by
 * invite or by teacher approval, never by payment, and leaving keeps the learner's progress
 * readable for a stated window. An archived course keeps progress readable and blocks lessons.
 */

const DAY = 86_400_000

export const ENROLMENT_MODES = ['open', 'invite', 'approval'] as const
export type EnrolmentMode = (typeof ENROLMENT_MODES)[number]

export const ENROLMENT_STATES = ['active', 'requested', 'left'] as const
export type EnrolmentState = (typeof ENROLMENT_STATES)[number]

/** Days a learner's progress stays readable after they leave a course (LMS-083 rule 6). */
export const LEAVE_WINDOW_DAYS = 90

export function isEnrolmentMode(value: string): value is EnrolmentMode {
  return (ENROLMENT_MODES as readonly string[]).includes(value)
}

export function isEnrolmentState(value: string): value is EnrolmentState {
  return (ENROLMENT_STATES as readonly string[]).includes(value)
}

/** The course facts the enrolment rules read. */
export interface CourseForEnrolment {
  /** A draft course cannot be enrolled in and is not listed in search. */
  published: boolean
  /** Archived after enrolment: progress stays readable, new lessons do not open. */
  archived: boolean
  mode: EnrolmentMode
  /** True when this learner holds an invite for the course. */
  invited?: boolean
  /** No teacher is left (LMS-205): the course stays listed and readable, new enrolments pause. */
  unstaffed?: boolean
}

/** One learner's row for one course, as stored. */
export interface EnrolmentRecord {
  state: EnrolmentState
  enrolledAt: number | null
  requestedAt: number | null
  leftAt: number | null
  lastActivityAt: number | null
}

export type EnrolmentErrorCode =
  | 'not_published'
  | 'archived'
  | 'invite_required'
  | 'already_enrolled'
  | 'already_requested'
  | 'not_active'
  | 'not_requested'
  | 'unstaffed'

/** What the course page states before the learner tries anything. */
export type EnrolmentAvailability =
  | { kind: 'enrolled' }
  | { kind: 'pending' }
  | { kind: 'open' }
  | { kind: 'by_invite' }
  | { kind: 'by_approval' }
  | { kind: 'closed'; reason: 'not_published' | 'archived' | 'unstaffed' }

export function availability(
  course: CourseForEnrolment,
  record?: EnrolmentRecord | null,
): EnrolmentAvailability {
  if (record?.state === 'active') return { kind: 'enrolled' }
  if (record?.state === 'requested') return { kind: 'pending' }
  if (!course.published) return { kind: 'closed', reason: 'not_published' }
  if (course.archived) return { kind: 'closed', reason: 'archived' }
  if (course.unstaffed) return { kind: 'closed', reason: 'unstaffed' }
  if (course.mode === 'invite') return { kind: 'by_invite' }
  if (course.mode === 'approval') return { kind: 'by_approval' }
  return { kind: 'open' }
}

export type EnrolDecision =
  | { ok: true; state: 'active' | 'requested'; at: number; restarted: boolean }
  | { ok: false; error: { code: EnrolmentErrorCode } }

/** An open course enrols in one action; a course by approval records a request with a time. */
export function enrol(
  course: CourseForEnrolment,
  record: EnrolmentRecord | null | undefined,
  now: number,
): EnrolDecision {
  if (!course.published) return { ok: false, error: { code: 'not_published' } }
  if (course.archived) return { ok: false, error: { code: 'archived' } }
  if (course.unstaffed) return { ok: false, error: { code: 'unstaffed' } }
  if (record?.state === 'active') return { ok: false, error: { code: 'already_enrolled' } }
  if (record?.state === 'requested') return { ok: false, error: { code: 'already_requested' } }
  if (course.mode === 'invite' && !course.invited) {
    return { ok: false, error: { code: 'invite_required' } }
  }
  return {
    ok: true,
    state: course.mode === 'approval' ? 'requested' : 'active',
    at: now,
    restarted: record?.state === 'left',
  }
}

export type LeaveDecision =
  { ok: true; at: number } | { ok: false; error: { code: EnrolmentErrorCode } }

/** Leaving is the learner's own action, and it is not a refusal of the course. */
export function leave(record: EnrolmentRecord | null | undefined, now: number): LeaveDecision {
  if (!record || record.state !== 'active') return { ok: false, error: { code: 'not_active' } }
  return { ok: true, at: now }
}

/** A teacher approves a request, and the request time is kept as the record of asking. */
export function approveRequest(
  record: EnrolmentRecord | null | undefined,
  now: number,
): LeaveDecision {
  if (!record || record.state !== 'requested') {
    return { ok: false, error: { code: 'not_requested' } }
  }
  return { ok: true, at: now }
}

/** When the learner's progress stops being readable, or null while it never ends. */
export function progressExpiry(
  record: EnrolmentRecord | null | undefined,
  windowDays: number = LEAVE_WINDOW_DAYS,
): number | null {
  if (!record) return null
  if (record.state === 'active') return null
  if (record.state !== 'left' || record.leftAt === null) return null
  return record.leftAt + windowDays * DAY
}

/** Progress stays readable inside the window after leaving, then goes. */
export function progressReadable(
  record: EnrolmentRecord | null | undefined,
  now: number,
  windowDays: number = LEAVE_WINDOW_DAYS,
): boolean {
  if (!record) return false
  if (record.state === 'active') return true
  const expiry = progressExpiry(record, windowDays)
  return expiry !== null && now < expiry
}

export type LessonAccess =
  { open: true } | { open: false; reason: 'not_enrolled' | 'archived' | 'window_ended' }

/** Whether a lesson opens: an archived course keeps progress readable but opens no new lesson. */
export function lessonAccess(
  course: CourseForEnrolment,
  record: EnrolmentRecord | null | undefined,
  now: number,
  windowDays: number = LEAVE_WINDOW_DAYS,
): LessonAccess {
  if (!progressReadable(record, now, windowDays)) {
    const expiry = progressExpiry(record, windowDays)
    return { open: false, reason: expiry !== null ? 'window_ended' : 'not_enrolled' }
  }
  if (course.archived) return { open: false, reason: 'archived' }
  return { open: true }
}

/** The sentence the course page states about leaving, from the same configuration. */
export function leaveStatement(windowDays: number = LEAVE_WINDOW_DAYS): string {
  return `Your progress stays readable for ${windowDays} days after you leave.`
}

/** Enrolment never charges anything: no field of a record names a price or a payment. */
export const MONEY_FIELD_NAMES = [
  'price',
  'amount',
  'currency',
  'payment',
  'paymentId',
  'charge',
  'fee',
  'cost',
] as const

export function carriesMoney(value: Record<string, unknown>): boolean {
  return Object.keys(value).some((key) => (MONEY_FIELD_NAMES as readonly string[]).includes(key))
}
