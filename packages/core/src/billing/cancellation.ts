/**
 * Cancelling the subscription (CNL-001 to CNL-003, spec 15.61).
 *
 * Cancellation ends renewal at the period's end, never mid-period; the confirm names the consequences and
 * the three things that never happen; the tail runs in full; uncancelling is one action while the period
 * runs, and a return after the end is a new subscription at current terms. Pure; billing state lives
 * elsewhere.
 */

export interface CancelInput {
  actorIsOwner: boolean
  /** The owner re-entered their sign-in for this billing change (BIL-002's discipline). */
  reauthenticated: boolean
  /** The end of the paid period. */
  periodEndsAt: string
  now: string
  alreadyCancelled: boolean
  /** A pending plan change (spec 36) that cancellation must state the handling of. */
  pendingPlanChange: string | null
}

export type CancelDecision =
  | { allowed: false; reason: string }
  | { allowed: true; effectiveAt: string; confirm: CancelConfirm }

export interface CancelConfirm {
  /** The exact date the paid terms end (rule 2). */
  endsAt: string
  /** The three things that never happen, always stated (BIL-004). */
  neverHappens: readonly string[]
  pendingChangeNote: string | null
  /** The confirm is one action: no survey, no chain (rule 4). */
  requiresSurvey: false
  extraConfirmSteps: 0
}

export const CANCEL_NEVER_HAPPENS = [
  'No lockout: you keep reading and exporting everything.',
  'No deletion: nothing is deleted because you cancelled.',
  'No data loss: your data stays, on the free terms.',
] as const

export function decideCancel(i: CancelInput): CancelDecision {
  if (!i.actorIsOwner)
    return { allowed: false, reason: 'only the owner can cancel the subscription' }
  if (!i.reauthenticated)
    return { allowed: false, reason: 'sign in again to confirm a billing change' }
  if (i.alreadyCancelled) return { allowed: false, reason: 'renewal is already cancelled' }
  if (new Date(i.periodEndsAt).getTime() <= new Date(i.now).getTime()) {
    return { allowed: false, reason: 'the paid period has already ended' }
  }
  return {
    allowed: true,
    effectiveAt: i.periodEndsAt,
    confirm: {
      endsAt: i.periodEndsAt,
      neverHappens: CANCEL_NEVER_HAPPENS,
      pendingChangeNote: i.pendingPlanChange
        ? `Your pending change (${i.pendingPlanChange}) is dropped because renewal ends; you stay on the current plan until the end date.`
        : null,
      requiresSurvey: false,
      extraConfirmSteps: 0,
    },
  }
}

/** Every paid feature works to the stated end (CNL-002 rule 1). */
export function paidFeaturesActive(now: string, periodEndsAt: string): boolean {
  return new Date(now).getTime() < new Date(periodEndsAt).getTime()
}

export type UncancelDecision =
  | {
      allowed: true
      restores: 'ordinary-renewal'
      asksForPaymentMethod: false
      changesTerms: false
    }
  | { allowed: false; reason: string }

/** Uncancel is one action up to the period's end (CNL-003 rule 1). */
export function decideUncancel(i: {
  actorIsOwner: boolean
  reauthenticated: boolean
  cancelled: boolean
  periodEndsAt: string
  now: string
  paymentMethodStillValid: boolean
}): UncancelDecision {
  if (!i.actorIsOwner) return { allowed: false, reason: 'only the owner can restore renewal' }
  if (!i.reauthenticated)
    return { allowed: false, reason: 'sign in again to confirm a billing change' }
  if (!i.cancelled) return { allowed: false, reason: 'renewal is not cancelled' }
  if (!paidFeaturesActive(i.now, i.periodEndsAt)) {
    return {
      allowed: false,
      reason: 'the period has ended: start a new subscription at the current terms',
    }
  }
  if (!i.paymentMethodStillValid) {
    return {
      allowed: false,
      reason: 'the payment method no longer stands: add one to restore renewal',
    }
  }
  return {
    allowed: true,
    restores: 'ordinary-renewal',
    asksForPaymentMethod: false,
    changesTerms: false,
  }
}

/** A return after the end is a new subscription at current terms and price, stated on the screen. */
export const RESUBSCRIBE_STATEMENT =
  'Returning starts a new subscription at the current terms and price; the earlier price does not carry over.'
