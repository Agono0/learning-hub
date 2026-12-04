/**
 * The late policy stated before it is applied (spec LMS-094). Pure rules: no I/O, no clock.
 * One policy per course, shown on the assignment page from the moment it is published, and applied
 * exactly as stated with the arithmetic the learner can read. A hard cut off refuses and names the
 * cut off in the learner's zone; feedback only accepts the work and marks it ungraded for points.
 */

const DAY = 86_400_000

export const LATE_POLICIES = ['none', 'deduct_per_day', 'cutoff', 'feedback_only'] as const
export type LatePolicyKind = (typeof LATE_POLICIES)[number]

export const LATE_ROUNDING = ['round', 'floor', 'ceil'] as const
export type LateRounding = (typeof LATE_ROUNDING)[number]

export interface LatePolicy {
  kind: LatePolicyKind
  /** Points removed for each day late, when the kind is a deduction. */
  deductionPerDay?: number | null
  /** When the policy stops accepting anything at all. */
  cutoffAt?: number | null
  rounding?: LateRounding
}

export function isLatePolicyKind(value: string): value is LatePolicyKind {
  return (LATE_POLICIES as readonly string[]).includes(value)
}

/** The instant in `zone`, written for a reader of `locale` (the reader's, never a fixed one). */
function formatIn(zone: string, at: number, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: zone,
  }).format(new Date(at))
}

/** The one line the assignment page states before any deadline. */
export function latePolicyLine(policy: LatePolicy, zone: string, locale: string): string {
  switch (policy.kind) {
    case 'deduct_per_day':
      return `Late work loses ${policy.deductionPerDay ?? 0} points for each day late.`
    case 'cutoff':
      return policy.cutoffAt === null || policy.cutoffAt === undefined
        ? 'Late work is not accepted after the due time.'
        : `Late work is not accepted after ${formatIn(zone, policy.cutoffAt, locale)} (${zone}).`
    case 'feedback_only':
      return 'Late work is accepted for feedback only and gets no points.'
    default:
      return 'There is no penalty for late work.'
  }
}

/** Whole days late, counted from the stored absolute times, so a device clock cannot change it. */
export function daysLate(dueAt: number, submittedAt: number): number {
  if (submittedAt <= dueAt) return 0
  return Math.ceil((submittedAt - dueAt) / DAY)
}

function rounded(value: number, rounding: LateRounding): number {
  if (rounding === 'floor') return Math.floor(value)
  if (rounding === 'ceil') return Math.ceil(value)
  return Math.round(value)
}

export interface LateInput {
  policy: LatePolicy
  pointsMax: number
  dueAt: number | null
  submittedAt: number
  /** An extension replaces the due time for this learner. */
  extensionDueAt?: number | null
}

export type LateOutcome =
  | { accepted: true; late: false }
  | { accepted: true; late: true }
  | { accepted: true; late: true; ungraded: true }
  | {
      accepted: true
      late: true
      deduction: number
      pointsAfter: number
      daysLate: number
      arithmetic: string
    }
  | { accepted: false; reason: 'cutoff'; cutoffAt: number }

/** Applies exactly the stated policy, and returns the arithmetic the learner sees. */
export function applyLatePolicy(input: LateInput): LateOutcome {
  const dueAt = input.extensionDueAt ?? input.dueAt
  if (dueAt === null || input.submittedAt <= dueAt) return { accepted: true, late: false }
  if (input.policy.kind === 'cutoff') {
    const cutoffAt = input.policy.cutoffAt ?? dueAt
    if (input.submittedAt > cutoffAt) return { accepted: false, reason: 'cutoff', cutoffAt }
  }
  if (input.policy.kind === 'feedback_only') {
    return { accepted: true, late: true, ungraded: true }
  }
  if (input.policy.kind === 'deduct_per_day') {
    const days = daysLate(dueAt, input.submittedAt)
    const raw = days * (input.policy.deductionPerDay ?? 0)
    const deduction = Math.min(input.pointsMax, rounded(raw, input.policy.rounding ?? 'round'))
    const pointsAfter = Math.max(0, input.pointsMax - deduction)
    return {
      accepted: true,
      late: true,
      deduction,
      pointsAfter,
      daysLate: days,
      arithmetic: `${input.pointsMax} points - ${days} day${days === 1 ? '' : 's'} x ${input.policy.deductionPerDay ?? 0} = ${pointsAfter}`,
    }
  }
  return { accepted: true, late: true }
}

/** The policy belongs to the course and stops changing once the first submission exists. */
export function policyChangeAllowed(submissionCount: number): boolean {
  return submissionCount === 0
}

export function policyLockedStatement(): string {
  return 'The late policy is fixed once the first submission exists, so every learner meets the same rule.'
}
