/**
 * An optional cancellation reason (XSV-001 and XSV-002, spec 15.81).
 *
 * The small question at the exit door: why are you leaving, if you feel like saying.
 *
 * The rules this module holds:
 *
 * - One optional control with a handful of stated choices, never a required field or a survey, and
 *   the cancellation stays the primary action (XSV-001 rules 1 to 3). The free text is no longer
 *   collected (owner ruling, 2026-12-08): there is no store for the cancellation event, so the
 *   sentence was dropped at the write. The builders below still bound a text a caller supplies in
 *   process; no route supplies one.
 * - The answer attaches to the cancellation event, never to the person's profile (rule 4), and
 *   the cancellation completes identically with or without it (rule 5).
 * - Answers aggregate into counts over a stated period with the sample size stated, free texts
 *   readable in context, and no per-person or per-workspace churn score (XSV-002).
 */

export const CANCELLATION_REASONS = [
  'price',
  'missing-feature',
  'switching-tool',
  'project-ended',
  'other',
] as const
export type CancellationReason = (typeof CANCELLATION_REASONS)[number]

/** A free text a caller supplies in process is bounded and never required (XSV-001 rule 1). */
export const CANCELLATION_TEXT_MAX = 500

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
      reasonText: input.reasonText?.trim()
        ? input.reasonText.trim().slice(0, CANCELLATION_TEXT_MAX)
        : null,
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

/** The answer one cancellation carries once it is checked (decideCancellation). */
export interface CancellationAnswer {
  reason: CancellationReason | null
  text: string | null
}

export type CancellationDecision =
  | {
      ok: true
      /** Rule: the cancel works identically with or without an answer. */
      cancelled: true
      answer: CancellationAnswer | null
      /** Rule 4: the answer rides the event, never the profile. */
      storedOn: 'cancellation-event'
      storedOnProfile: false
      stepsToCancel: 1
    }
  | { ok: false; reason: string }

/**
 * Cancel with an optional answer. A bad answer never blocks the cancellation:
 * an unusable answer is dropped, and the cancellation still happens, because the
 * exit door opens with the same effort whether or not the user talks.
 */
export function decideCancellation(input: {
  answer: { reason: string | null; text: string | null } | null
}): CancellationDecision {
  if (input.answer === null) {
    return {
      ok: true,
      cancelled: true,
      answer: null,
      storedOn: 'cancellation-event',
      storedOnProfile: false,
      stepsToCancel: 1,
    }
  }
  const reason =
    input.answer.reason !== null &&
    (CANCELLATION_REASONS as readonly string[]).includes(input.answer.reason)
      ? (input.answer.reason as CancellationReason)
      : null
  const rawText = input.answer.text?.trim() ?? ''
  const text = rawText === '' ? null : rawText.slice(0, CANCELLATION_TEXT_MAX)
  const answer: CancellationAnswer | null =
    reason === null && text === null ? null : { reason, text }
  return {
    ok: true,
    cancelled: true,
    answer,
    storedOn: 'cancellation-event',
    storedOnProfile: false,
    stepsToCancel: 1,
  }
}

/** Rule 2: the confirm screen's shape. */
export function cancelConfirmShape(): {
  primaryAction: 'cancel-subscription'
  questionIsSecondary: true
  questionRequired: false
  multiStepSurvey: false
  extraStepsWhenAnswered: 0
} {
  return {
    primaryAction: 'cancel-subscription',
    questionIsSecondary: true,
    questionRequired: false,
    multiStepSurvey: false,
    extraStepsWhenAnswered: 0,
  }
}

/** Rule 4: what the collected answers are for. */
export function reasonReporting(): {
  attachesTo: 'cancellation-event'
  attachesToPersonProfile: false
  usedFor: readonly string[]
} {
  return {
    attachesTo: 'cancellation-event',
    attachesToPersonProfile: false,
    usedFor: ['reviewing why workspaces leave', 'copy and pricing review'],
  }
}
