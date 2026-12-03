/**
 * An optional cancellation reason (XSV-001 and XSV-002, spec 15.81).
 *
 * The small question at the exit door: why are you leaving, if you feel like saying.
 *
 * The rules this module holds:
 *
 * - One optional control with a handful of stated choices and a free-text "other", never a
 *   required field or a survey, and the cancellation stays the primary action (XSV-001 rules
 *   1 to 3).
 * - The answer attaches to the cancellation event, never to the person's profile (rule 4), and
 *   the cancellation completes identically with or without it (rule 5).
 * - Answers aggregate into counts over a stated period with the sample size stated, free texts
 *   readable in context, and no per-person or per-workspace churn score (XSV-002).
 */

export const CANCELLATION_REASONS = [
  'price',
  'missing feature',
  'switching tool',
  'project ended',
  'other',
] as const
export type CancellationReason = (typeof CANCELLATION_REASONS)[number]

export interface Cancellation {
  workspaceId: string
  cancelledAt: string
  reasonChoice: CancellationReason | null
  reasonText: string | null
}

/** XSV-001 rules 1 to 3: optional in fact, cancellation primary, a short honest list. */
export function confirmScreen(): {
  question: string
  choices: readonly string[]
  optional: true
  primaryAction: 'cancel the subscription'
  questionIsSecondary: true
} {
  return {
    question: 'Why are you leaving? Optional, and you can skip it.',
    choices: CANCELLATION_REASONS,
    optional: true,
    primaryAction: 'cancel the subscription',
    questionIsSecondary: true,
  }
}

/** XSV-001 rules 4 and 5: the answer rides the event, and the cancel completes either way. */
export function cancel(input: {
  workspaceId: string
  at: string
  reasonChoice?: string | null
  reasonText?: string | null
}): { cancelled: true; event: Cancellation; samePathWithOrWithoutAnswer: true } {
  const choice = CANCELLATION_REASONS.includes(input.reasonChoice as CancellationReason)
    ? (input.reasonChoice as CancellationReason)
    : null
  return {
    cancelled: true,
    event: {
      workspaceId: input.workspaceId,
      cancelledAt: input.at,
      reasonChoice: choice,
      reasonText: input.reasonText?.trim() ? input.reasonText.trim() : null,
    },
    samePathWithOrWithoutAnswer: true,
  }
}

/** XSV-002 rules 1, 2 and 4: counts by reason over a stated period, with the sample size stated. */
export function reasonReport(input: {
  cancellations: readonly Cancellation[]
  from: string
  to: string
}): {
  period: { from: string; to: string }
  counts: readonly { reason: string; count: number }[]
  sampleSize: number
  freeTexts: readonly { workspaceId: string; text: string }[]
  sampleLine: string
} {
  const inPeriod = input.cancellations.filter(
    (cancellation) =>
      Date.parse(cancellation.cancelledAt) >= Date.parse(input.from) &&
      Date.parse(cancellation.cancelledAt) <= Date.parse(input.to),
  )
  const counts = CANCELLATION_REASONS.map((reason) => ({
    reason,
    count: inPeriod.filter((cancellation) => cancellation.reasonChoice === reason).length,
  })).filter((row) => row.count > 0)
  const freeTexts = inPeriod
    .filter((cancellation) => cancellation.reasonText !== null)
    .map((cancellation) => ({
      workspaceId: cancellation.workspaceId,
      text: cancellation.reasonText as string,
    }))
  return {
    period: { from: input.from, to: input.to },
    counts,
    sampleSize: inPeriod.length,
    freeTexts,
    sampleLine: `${inPeriod.length} cancellation${inPeriod.length === 1 ? '' : 's'} in this period. A count of two presented like a trend is a story, not data.`,
  }
}

/** XSV-002 rule 3: no churn score, stated where the report lives. */
export function noChurnScoring(): { exists: false; why: string } {
  return {
    exists: false,
    why: 'No per-person or per-workspace churn scoring is built from reasons. An exit interview that follows the person around is surveillance with a polite face.',
  }
}

/** XSV-001 rule 4: the answer is about a moment in the product, not a trait of the person. */
export function storageBoundary(): { attachedTo: 'the cancellation event'; notTo: 'the profile' } {
  return { attachedTo: 'the cancellation event', notTo: 'the profile' }
}
