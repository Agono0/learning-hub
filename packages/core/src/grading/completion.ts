/**
 * A mark that feeds completion (spec LMS-156). The threshold is a band boundary from the course
 * scale, not a free number, and it is stated before submission. A passed mark feeds the completion
 * audit; it never issues a certificate by itself, and a correction below the threshold routes to
 * the audit rather than revoking anything.
 */
import { convertToBand } from './rubric'
import type { CourseScale } from './scale'

export type PassState = 'passed' | 'not_yet' | null

/** The only values a threshold may take: the bottom edge of each band. */
export function thresholdOptions(scale: CourseScale | null): number[] {
  if (!scale || scale.kind !== 'percentage') return []
  return scale.bands.map((band) => band.from)
}

export type ThresholdCheck =
  { ok: true; threshold: number | null } | { ok: false; code: 'not_a_boundary'; allowed: number[] }

export function checkThreshold(value: number | null, scale: CourseScale | null): ThresholdCheck {
  const allowed = thresholdOptions(scale)
  if (value === null) return { ok: true, threshold: null }
  if (!Number.isFinite(value) || !allowed.includes(value)) {
    return { ok: false, code: 'not_a_boundary', allowed }
  }
  return { ok: true, threshold: value }
}

/** A course with no threshold has no mark-based completion at all, rather than a default number. */
export function markBasedCompletion(threshold: number | null | undefined): boolean {
  return typeof threshold === 'number'
}

/** The state is decided on the percentage the mark falls in, not on the raw total. */
export function passState(percent: number | null, threshold: number | null | undefined): PassState {
  if (percent === null || !markBasedCompletion(threshold)) return null
  return percent >= (threshold as number) ? 'passed' : 'not_yet'
}

export interface CompletionCheck {
  passed: boolean
  feeds: 'completion_audit' | null
  certificate: 'none'
  sentence: string
}

/** What a passed mark does: it feeds the audit, and it writes no certificate. */
export function completionCheck(input: {
  total: number | null
  maximum: number
  threshold: number | null | undefined
  scale: CourseScale | null
}): CompletionCheck {
  const percent =
    input.total !== null && input.maximum > 0 && input.scale
      ? (convertToBand(input.total, input.maximum, input.scale)?.percent ?? null)
      : null
  const state = passState(percent, input.threshold)
  if (state === null) {
    return {
      passed: false,
      feeds: null,
      certificate: 'none',
      sentence: 'No threshold is set, so this mark does not decide completion.',
    }
  }
  return {
    passed: state === 'passed',
    feeds: 'completion_audit',
    certificate: 'none',
    sentence:
      state === 'passed'
        ? `The mark is ${percent} percent, meets the threshold of ${input.threshold} and goes to the completion audit. No certificate is issued by the mark.`
        : `The mark is ${percent} percent, below the threshold of ${input.threshold}, so it does not feed completion.`,
  }
}

export type CorrectionRoute = 'completion_audit' | 'none'

/** A correction that drops a mark below the threshold routes to the audit; nothing is revoked. */
export function correctionRoute(input: {
  previous: number
  next: number
  threshold: number | null | undefined
}): CorrectionRoute {
  if (!markBasedCompletion(input.threshold)) return 'none'
  const threshold = input.threshold as number
  const wasPassing = input.previous >= threshold
  const isPassing = input.next >= threshold
  return wasPassing && !isPassing ? 'completion_audit' : 'none'
}
