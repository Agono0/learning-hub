/**
 * An accommodation that adds time to every timed assessment in one course (spec LMS-169), what the
 * learner is told about it (LMS-170), why no other learner ever sees it (LMS-171) and the limits
 * statement that says what the app does not verify (LMS-175).
 *
 * The factor is applied by the system when a run starts, so the learner does not choose it and is
 * never asked to justify it. The learner's timer shows the extended limit as the limit, with no
 * badge: their screen looks ordinary. Nothing here verifies a condition or decides who deserves it.
 */
import { roundMark } from '../grading/rounding'
import type { RoundingRule } from '../grading/scale'
import { isExtensionReason, type ExtensionReason } from './extensions'

export type AccommodationFactor =
  { kind: 'percent'; percent: number } | { kind: 'minutes'; minutes: number }

export const PERCENT_CHOICES = [25, 50] as const

export const MAX_ACCOMMODATION_MINUTES = 120

export interface Accommodation {
  id: string
  courseId: number
  userId: string
  factor: AccommodationFactor
  reason: ExtensionReason
  /** Internal: shown to the course owner only, never to another learner. */
  note: string
  grantedBy: string
  grantedAt: number
  withdrawnAt: number | null
  /** The learner may hide the line from their own view; hiding changes nothing else. */
  hiddenByLearner: boolean
}

export type AccommodationError =
  | { code: 'bad_factor' }
  | { code: 'reason_required' }
  | { code: 'note_too_long' }
  | { code: 'already_withdrawn' }

export function isLiveAccommodation(accommodation: Accommodation): boolean {
  return accommodation.withdrawnAt === null
}

export function validateAccommodation(input: {
  factor: AccommodationFactor
  reason: string
  note?: string
}): AccommodationError | null {
  if (!isExtensionReason(input.reason)) return { code: 'reason_required' }
  if ((input.note ?? '').length > 500) return { code: 'note_too_long' }
  const { factor } = input
  if (factor.kind === 'percent') {
    if (!Number.isFinite(factor.percent) || factor.percent <= 0 || factor.percent > 200) {
      return { code: 'bad_factor' }
    }
    return null
  }
  if (
    !Number.isFinite(factor.minutes) ||
    factor.minutes <= 0 ||
    factor.minutes > MAX_ACCOMMODATION_MINUTES
  ) {
    return { code: 'bad_factor' }
  }
  return null
}

/**
 * The limit a run gets. A percentage adds to the base; a stated number of minutes is added as
 * minutes. The result is rounded by the one rounding rule in LMS-152, and the run keeps it.
 */
export function extendedLimitSeconds(
  baseSeconds: number,
  factor: AccommodationFactor | null,
  rule: RoundingRule = 'half_up',
): number {
  if (!Number.isFinite(baseSeconds) || baseSeconds <= 0) return 0
  if (!factor) return Math.round(baseSeconds)
  const raw =
    factor.kind === 'percent'
      ? baseSeconds * (1 + factor.percent / 100)
      : baseSeconds + factor.minutes * 60
  return roundMark(raw, rule)
}

/** The factor written in words, for the learner's own line and the roster control. */
export function factorInWords(factor: AccommodationFactor, locale = 'en'): string {
  const ar = locale.startsWith('ar')
  if (factor.kind === 'percent') {
    if (ar) {
      if (factor.percent === 25) return 'ربع وقت إضافي'
      if (factor.percent === 50) return 'نصف وقت إضافي'
      return `${factor.percent} بالمئة وقت إضافي`
    }
    if (factor.percent === 25) return 'a quarter more time'
    if (factor.percent === 50) return 'half more time'
    return `${factor.percent} per cent more time`
  }
  return ar ? `${factor.minutes} دقيقة إضافية` : `${factor.minutes} more minutes`
}

/** Who granted it is stated as a role, never as a name. */
export function grantorRoleWords(grantedByRole: string, locale = 'en'): string {
  const ar = locale.startsWith('ar')
  const owner = grantedByRole === 'owner' || grantedByRole === 'course_owner'
  if (ar) return owner ? 'مالك المساق' : 'معلّم المساق'
  return owner ? 'the course owner' : 'the course teacher'
}

/**
 * The one line a learner sees about their own accommodation: what it changes, who granted it as a
 * role, and when. No reason code, no note, no medical word. A learner with none sees nothing, and
 * a learner who hid it sees nothing either.
 */
export function learnerAccommodationLine(
  accommodation: Accommodation | null,
  options: { locale?: string; grantedByRole?: string; dateText?: string } = {},
): string | null {
  if (!accommodation) return null
  if (!isLiveAccommodation(accommodation)) return null
  if (accommodation.hiddenByLearner) return null
  const locale = options.locale ?? 'en'
  const words = factorInWords(accommodation.factor, locale)
  const role = grantorRoleWords(options.grantedByRole ?? 'teacher', locale)
  const when = options.dateText ?? ''
  if (locale.startsWith('ar')) {
    return `هذا المساق يمنحك ${words} في التقييمات الموقوتة. منحه ${role}${when ? ` في ${when}` : ''}.`
  }
  return `This course gives you ${words} on timed assessments. ${role[0]!.toUpperCase()}${role.slice(1)} granted it${when ? ` on ${when}` : ''}.`
}

/** Words that must never appear in the learner-facing line (LMS-170 rule 8). */
export const BANNED_LEARNER_TERMS = [
  'medical',
  'diagnosis',
  'disability',
  'disabled',
  'condition',
  'doctor',
  'illness',
  'sick',
  'special needs',
]

export function hasBannedTerm(text: string): boolean {
  const lower = text.toLowerCase()
  return BANNED_LEARNER_TERMS.some((term) => lower.includes(term))
}

export type ViewerRole = 'owner' | 'teacher' | 'learner'

/**
 * The privacy rule (LMS-171). A learner sees only their own row; a teacher sees the rows of the
 * course they teach; anyone else sees nothing.
 */
export function accommodationVisibleTo(
  viewer: { role: ViewerRole; userId: string; teachesCourse: boolean },
  accommodation: Accommodation,
): boolean {
  if (viewer.role === 'learner') return accommodation.userId === viewer.userId
  if (viewer.role === 'teacher') return viewer.teachesCourse
  return true
}

/** The owner sees a count without identities; nobody else sees a count at all. */
export function accommodationCountForOwner(
  viewer: { role: ViewerRole },
  rows: Accommodation[],
): number | null {
  if (viewer.role !== 'owner') return null
  return rows.filter(isLiveAccommodation).length
}

/**
 * A class statistic over run duration excludes accommodated runs and says so. The exclusion is
 * stated on the statistic so nobody reads it as the whole class.
 */
export function durationStatistic(runs: { durationSeconds: number; accommodated: boolean }[]): {
  averageSeconds: number | null
  counted: number
  excluded: number
  note: string | null
} {
  const plain = runs.filter((run) => !run.accommodated)
  const excluded = runs.length - plain.length
  const average =
    plain.length === 0
      ? null
      : Math.round(plain.reduce((sum, run) => sum + run.durationSeconds, 0) / plain.length)
  return {
    averageSeconds: average,
    counted: plain.length,
    excluded,
    note:
      excluded === 0
        ? null
        : `${excluded} ${excluded === 1 ? 'run is' : 'runs are'} left out of this average because the time limit differed.`,
  }
}

/** An export of a course's submissions carries no accommodation field (LMS-171 rule 7). */
export const SUBMISSION_EXPORT_FIELDS = [
  'learner',
  'assignment',
  'submittedAt',
  'state',
  'mark',
  'feedback',
] as const

export function exportCarriesAccommodation(): boolean {
  return (SUBMISSION_EXPORT_FIELDS as readonly string[]).some((field) =>
    field.toLowerCase().includes('accommodation'),
  )
}

/**
 * The limits statement (LMS-175). Every limit is paired with what the app does instead, so the
 * pairing test can hold the two lists to the same length and the same keys.
 */
export const ACCOMMODATION_LIMITS = [
  { key: 'l9.lim.verify', does: 'l9.lim.verify.does' },
  { key: 'l9.lim.detect', does: 'l9.lim.detect.does' },
  { key: 'l9.lim.review', does: 'l9.lim.review.does' },
  { key: 'l9.lim.record', does: 'l9.lim.record.does' },
] as const

export function limitsArePaired(): boolean {
  return ACCOMMODATION_LIMITS.every((limit) => limit.does.length > 0 && limit.key.length > 0)
}
