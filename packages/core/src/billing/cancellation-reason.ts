/**
 * An optional cancellation reason (XSV-001 to XSV-003, spec 15.81).
 *
 * The small question at the exit door: why are you leaving, if you feel like
 * saying. Cancellation itself is one clean act with its consequences named; a
 * reason question must never become friction, a gate, or a guilt trip on that
 * path.
 *
 * The rules this module holds:
 *
 * - One control with a handful of stated choices plus a free-text "other", never
 *   required, never a multi-step survey, never a gate (rule 1).
 * - The confirm's primary action stays the cancellation itself (rule 2).
 * - The choices are honest and few (rule 3).
 * - The answer attaches to the cancellation event, never to the person's profile
 *   (rule 4): it is feedback about the product at a moment, not a trait.
 */

/** The stated choices, reviewed like copy (rule 3). */
export const CANCELLATION_REASONS = [
  'price',
  'missing-feature',
  'switching-tool',
  'project-ended',
  'other',
] as const

export type CancellationReason = (typeof CANCELLATION_REASONS)[number]

/** Free text is bounded and never required (rule 1). */
export const CANCELLATION_TEXT_MAX = 500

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
