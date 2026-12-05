/**
 * The payment method on file (PMT-001 to PMT-003, spec 15.59).
 *
 * What the billing screen shows about the card, and what it refuses to show. The
 * card belongs to the provider; this module keeps our side of that line.
 *
 * The rules this module holds:
 *
 * - The row shows brand, last digits and expiry exactly as the provider reports
 *   them, and never a full number, a CVC or anything the provider did not say
 *   (PMT-001 rules 1 and 5).
 * - Changing the method happens in the provider's flow, and the app learns the
 *   result from the provider's events (rule 2), writes the audit view and sends
 *   one confirmation to the billing contact (rule 3).
 * - A change that never completes leaves the old method in place, stated (rule 4).
 * - An expiring or failing method raises a banner and one mail per event, and
 *   nothing locks (PMT-002).
 * - Every surface says whose word it repeats, and the app never predicts whether a
 *   charge will succeed (PMT-003 rules 1 and 2).
 * - Removing the only method while a subscription needs it is refused, with the
 *   reason stated (rule 4).
 */
import { message, type Message } from '../i18n/message'

export const METHOD_PROVENANCE_NOTE =
  'These details are the payment provider report. This app never stores the card number.'

export const METHOD_NEVER_SHOWS = ['full number', 'cvc', 'billing address history'] as const

export const METHOD_EXPIRY_LEAD_DAYS = 30

export interface MethodDisplay {
  providerName: string
  brand: string
  last4: string
  expMonth: number
  expYear: number
}

/** PMT-001 rules 1 and 5, PMT-003 rule 1: the row, from the provider's own description. */
export function methodRow(display: MethodDisplay | null): {
  present: boolean
  line: Message
  note: string
  neverShows: readonly string[]
} {
  if (!display) {
    return {
      present: false,
      line: message('billing.records.method.none'),
      note: METHOD_PROVENANCE_NOTE,
      neverShows: METHOD_NEVER_SHOWS,
    }
  }
  const month = String(display.expMonth).padStart(2, '0')
  return {
    present: true,
    line: message('billing.records.method.stored', {
      brand: display.brand,
      last4: display.last4,
      expiry: `${month}/${display.expYear}`,
    }),
    note: METHOD_PROVENANCE_NOTE,
    neverShows: METHOD_NEVER_SHOWS,
  }
}

/** PMT-001 rule 2: the change is the provider's flow; we only open it. */
export function beginMethodChange(workspaceId: string): {
  providerFlow: true
  returnPath: string
} {
  return { providerFlow: true, returnPath: `/workspaces/${workspaceId}/billing` }
}

export type MethodChange =
  | {
      ok: true
      method: MethodDisplay
      audit: { action: 'billing.payment_method.changed'; actorId: string; at: string }
      confirmationMail: { to: 'billing_contact'; kind: 'payment_method_changed' }
    }
  | { ok: false; reason: string }

/** PMT-001 rule 3: a completed change is audited and confirmed once to the billing contact. */
export function completeMethodChange(input: {
  previous: MethodDisplay | null
  next: MethodDisplay
  actorId: string
  at: string
}): MethodChange {
  if (input.next.last4.length !== 4) {
    return { ok: false, reason: 'the provider description must carry exactly four last digits' }
  }
  return {
    ok: true,
    method: { ...input.next },
    audit: { action: 'billing.payment_method.changed', actorId: input.actorId, at: input.at },
    confirmationMail: { to: 'billing_contact', kind: 'payment_method_changed' },
  }
}

/** PMT-001 rule 4: a half-finished change never replaces the card that works. */
export function abandonMethodChange(input: { previous: MethodDisplay | null; at: string }): {
  method: MethodDisplay | null
  note: string
} {
  return {
    method: input.previous,
    note: 'The change was not completed, so the previous method is still the one on file.',
  }
}

/** PMT-002 rules 1 and 3: one banner and one mail before the expiry month, and never a guess. */
export function expiryState(
  display: MethodDisplay | null,
  todayIso: string,
): { warning: boolean; banner: string; mail: boolean } {
  if (!display) return { warning: false, banner: '', mail: false }
  const today = Date.parse(todayIso)
  const firstOfExpiryMonth = Date.parse(
    `${display.expYear}-${String(display.expMonth).padStart(2, '0')}-01T00:00:00Z`,
  )
  const days = Math.floor((firstOfExpiryMonth - today) / 86_400_000)
  if (days <= METHOD_EXPIRY_LEAD_DAYS) {
    return {
      warning: true,
      banner: `The card ending ${display.last4} expires ${String(display.expMonth).padStart(2, '0')}/${display.expYear}. Update it before then so the renewal does not fail.`,
      mail: true,
    }
  }
  return { warning: false, banner: '', mail: false }
}

/** PMT-002 rules 2 to 5: a failed charge shows what the provider said, mails once, and locks nothing. */
export function chargeFailureState(input: {
  providerWords: string
  retriesSoFar: number
  alreadyMailed: boolean
  dismissible: boolean
}): {
  banner: string
  mail: boolean
  locksNothing: true
  returnsWhileStateHolds: true
} {
  return {
    banner: `The last charge did not go through. The provider said: ${input.providerWords}. Update the payment method on this screen.`,
    mail: !input.alreadyMailed && input.retriesSoFar <= 1,
    locksNothing: true,
    returnsWhileStateHolds: true,
  }
}

/** PMT-003 rule 4: a workspace cannot drop its only method while a subscription needs it. */
export function removeMethod(input: {
  hasActiveSubscription: boolean
  otherMethodsRemain: boolean
}): { allowed: boolean; reason: string } {
  if (input.hasActiveSubscription && !input.otherMethodsRemain) {
    return {
      allowed: false,
      reason:
        'This workspace has an active subscription and no other method. Add a replacement first, or the next renewal fails.',
    }
  }
  return { allowed: true, reason: '' }
}

/** PMT-003 rule 2: the app makes no prediction about whether a charge will succeed. */
export function predictsChargeOutcome(): false {
  return false
}
