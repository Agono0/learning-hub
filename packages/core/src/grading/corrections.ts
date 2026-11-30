/**
 * Correcting a released mark (spec LMS-157). A correction names its reason from a fixed list and a
 * note, writes a new released value while the earlier one keeps its release time, tells the learner
 * both values without saying who erred, routes a threshold crossing to the completion audit, and
 * never revokes a certificate.
 */
import { correctionRoute, type CorrectionRoute } from './completion'

export const CORRECTION_REASONS = [
  'arithmetic_error',
  'wrong_criterion',
  'adjudication',
  'other',
] as const
export type CorrectionReason = (typeof CORRECTION_REASONS)[number]

export interface MarkCorrection {
  submissionId: number
  oldValue: number
  newValue: number
  oldReleasedAt: number
  reason: CorrectionReason
  note: string
  actorId: string
  at: number
}

export type CorrectionError = 'reason_required' | 'note_required' | 'same_value'

export type CorrectionCheck =
  { ok: true; reason: CorrectionReason; note: string } | { ok: false; code: CorrectionError }

export function checkCorrection(input: {
  oldValue: number
  newValue: number
  reason: unknown
  note: string
}): CorrectionCheck {
  if (!CORRECTION_REASONS.includes(input.reason as CorrectionReason)) {
    return { ok: false, code: 'reason_required' }
  }
  const note = input.note.trim()
  if (note.length === 0) return { ok: false, code: 'note_required' }
  if (input.newValue === input.oldValue) return { ok: false, code: 'same_value' }
  return { ok: true, reason: input.reason as CorrectionReason, note }
}

/** What the learner reads: both values and when each applied, and no blame. */
export function correctionNotice(
  correction: MarkCorrection,
  dates: { old: string; next: string },
): string {
  return `The mark changed from ${correction.oldValue} on ${dates.old} to ${correction.newValue} on ${dates.next}. Reason: ${reasonLabel(correction.reason)}.`
}

export function reasonLabel(reason: CorrectionReason): string {
  if (reason === 'arithmetic_error') return 'an arithmetic error'
  if (reason === 'wrong_criterion') return 'the wrong criterion was marked'
  if (reason === 'adjudication') return 'an adjudication changed the value'
  return 'another reason'
}

/** A correction never revokes a certificate; revocation is its own explicit decision. */
export function certificateAfterCorrection(): 'none' {
  return 'none'
}

export interface CorrectionOutcome {
  route: CorrectionRoute
  certificate: 'none'
  notice: string
}

export function correctionOutcome(input: {
  oldPercent: number
  newPercent: number
  threshold: number | null | undefined
  correction: MarkCorrection
  dates: { old: string; next: string }
}): CorrectionOutcome {
  return {
    route: correctionRoute({
      previous: input.oldPercent,
      next: input.newPercent,
      threshold: input.threshold,
    }),
    certificate: certificateAfterCorrection(),
    notice: correctionNotice(input.correction, input.dates),
  }
}
