/**
 * The renewal reminder before the charge (RNM-001 to RNM-003, spec 15.76).
 *
 * One reminder per renewal, a stated number of days ahead, scheduled from the provider's renewal date and
 * moved when that date moves. Cancelled, paused and trial workspaces get none, and the subscription screen
 * says so. The amount comes from the one invoice-preview computation (BIL-001), never a parallel estimate.
 * Pure; the scheduler and the mail path call these.
 */

/** Days before the charge the reminder goes out. Proposal: the spec states a number but not its value. */
export const RENEWAL_REMINDER_DAYS = 7

export type ReminderSuppression = 'cancelled' | 'paused' | 'trial'

export interface RenewalState {
  /** The provider's stated renewal (charge) instant. */
  renewalAt: string
  suppressed: ReminderSuppression | null
  /** The renewal instant the last reminder was sent for; null when none was sent. */
  lastRemindedFor: string | null
}

export type ReminderPlan =
  | { action: 'suppressed'; reason: ReminderSuppression; screenLine: string }
  | { action: 'already-sent'; screenLine: string }
  | { action: 'wait'; sendAt: string; screenLine: string }
  | { action: 'send-now'; sendAt: string; screenLine: string }
  | { action: 'too-late'; screenLine: string }

const SUPPRESSED_LINES: Record<ReminderSuppression, string> = {
  cancelled: 'No renewal reminder is scheduled: this subscription is cancelled and will not renew.',
  paused: 'No renewal reminder is scheduled while the subscription is paused.',
  trial: 'No renewal reminder is scheduled: a trial is not a subscription.',
}

function minus(iso: string, days: number): string {
  return new Date(new Date(iso).getTime() - days * 86_400_000).toISOString()
}

/** What to do with the reminder for a renewal right now. A moved renewal date moves `sendAt` (rule 4). */
export function planReminder(
  state: RenewalState,
  now: string,
  days: number = RENEWAL_REMINDER_DAYS,
): ReminderPlan {
  if (state.suppressed) {
    return {
      action: 'suppressed',
      reason: state.suppressed,
      screenLine: SUPPRESSED_LINES[state.suppressed],
    }
  }
  if (state.lastRemindedFor === state.renewalAt) {
    return { action: 'already-sent', screenLine: 'The renewal reminder for this charge was sent.' }
  }
  const sendAt = minus(state.renewalAt, days)
  const t = new Date(now).getTime()
  if (t >= new Date(state.renewalAt).getTime()) {
    return {
      action: 'too-late',
      screenLine: 'The charge date has passed; no reminder is sent after it.',
    }
  }
  if (t >= new Date(sendAt).getTime()) {
    return {
      action: 'send-now',
      sendAt,
      screenLine: `A renewal reminder goes out now, ${days} days or less before the charge.`,
    }
  }
  return {
    action: 'wait',
    sendAt,
    screenLine: `A renewal reminder is scheduled for ${sendAt.slice(0, 10)}.`,
  }
}

/** The upcoming invoice as the one preview computation reports it (rule 4 of RNM-002). */
export interface InvoicePreview {
  amountMinor: number
  currency: string
  chargeAt: string
  workspaceName: string
  planName: string
  seats: number
  /** An offer that ends at this renewal; the reminder then shows the full price and says so. */
  offerEndsAtRenewal: boolean
  pendingPlanChange: string | null
}

export interface ReminderMail {
  amountMinor: number
  currency: string
  chargeAt: string
  workspaceName: string
  planName: string
  seats: number
  notes: string[]
  exit: string
}

export const REMINDER_EXIT_LINE =
  'You can cancel any time; it takes effect at the end of the current period.'

/** Build the mail facts from the preview: the same numbers the invoice will carry, never a re-estimate. */
export function reminderFromPreview(preview: InvoicePreview): ReminderMail {
  const notes: string[] = []
  if (preview.offerEndsAtRenewal)
    notes.push('Your offer ends with this renewal, so the full price applies.')
  if (preview.pendingPlanChange)
    notes.push(`A scheduled change takes effect: ${preview.pendingPlanChange}.`)
  return {
    amountMinor: preview.amountMinor,
    currency: preview.currency,
    chargeAt: preview.chargeAt,
    workspaceName: preview.workspaceName,
    planName: preview.planName,
    seats: preview.seats,
    notes,
    exit: REMINDER_EXIT_LINE,
  }
}

/** Whether a drafted mail still matches the preview to the digit; a mismatch must not be sent. */
export function reminderMatchesPreview(mail: ReminderMail, preview: InvoicePreview): boolean {
  return (
    mail.amountMinor === preview.amountMinor &&
    mail.currency === preview.currency &&
    mail.chargeAt === preview.chargeAt &&
    mail.seats === preview.seats
  )
}
