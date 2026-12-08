/**
 * Marking an invoice settled by hand (MKP-001 to MKP-003, spec 15.64).
 *
 * The owner can assert that an unpaid invoice was settled outside the provider, with the method, the date
 * and the actor on the record. The mark rides the invoice state, never the document, never the provider and
 * never the plan; it ends overdue counting at the settlement date; unmarking appends a reversal and keeps
 * both events. Pure decisions; the repo writes rows and audit.
 */

import type { InvoicePayState } from './pay-state'

export const SETTLEMENT_METHODS = ['bank-transfer', 'cash', 'cheque', 'other'] as const
export type SettlementMethod = (typeof SETTLEMENT_METHODS)[number]

export interface MarkInput {
  actorIsOwner: boolean
  reauthenticated: boolean
  invoice: { payState: InvoicePayState; paidByProvider: boolean }
  method: string
  /** Calendar date (YYYY-MM-DD) the money was received. */
  settledOn: string
  referenceNote?: string
  now: string
}

export type MarkDecision =
  | { ok: false; reason: string }
  | {
      ok: true
      newState: 'hand-settled'
      /** Overdue counting ends here (MKP-002 rule 1). */
      overdueEndsOn: string
      audit: { method: SettlementMethod; settledOn: string }
      ledgerRow: { kind: 'settlement'; method: SettlementMethod }
      /** Stated on the action: nothing else moves. */
      providerTold: false
      touchesSubscription: false
      documentChanged: false
      /** No retraction mail for an overdue notice already sent. */
      retractionMail: false
    }

export function decideMarkSettled(i: MarkInput): MarkDecision {
  if (!i.actorIsOwner) return { ok: false, reason: 'only the owner can mark an invoice settled' }
  if (!i.reauthenticated) return { ok: false, reason: 'sign in again to confirm a billing change' }
  // Credit covering the whole gross is the one state where "not unpaid" is not the whole story:
  // there is nothing to record, so the refusal says why rather than naming a state back at the owner.
  if (i.invoice.payState === 'credited-zero')
    return { ok: false, reason: 'credit covers this invoice in full, so there is no payment to record' }
  if (i.invoice.payState !== 'unpaid')
    return {
      ok: false,
      reason: `an invoice that is ${i.invoice.payState} cannot be marked settled`,
    }
  if (!(SETTLEMENT_METHODS as readonly string[]).includes(i.method)) {
    return { ok: false, reason: `the method must be one of: ${SETTLEMENT_METHODS.join(', ')}` }
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(i.settledOn) || Number.isNaN(Date.parse(i.settledOn))) {
    return { ok: false, reason: 'give the settlement date as YYYY-MM-DD' }
  }
  if (i.settledOn > i.now.slice(0, 10))
    return { ok: false, reason: 'the settlement date cannot be in the future' }
  const method = i.method as SettlementMethod
  return {
    ok: true,
    newState: 'hand-settled',
    overdueEndsOn: i.settledOn,
    audit: { method, settledOn: i.settledOn },
    ledgerRow: { kind: 'settlement', method },
    providerTold: false,
    touchesSubscription: false,
    documentChanged: false,
    retractionMail: false,
  }
}

/** When the provider later reports the same invoice paid, both facts show with a reconciliation note. */
export function reconciliationNote(i: {
  handSettled: boolean
  providerPaid: boolean
}): string | null {
  return i.handSettled && i.providerPaid
    ? 'This invoice was marked settled by hand and the provider also reports it paid. The money may have been received twice; review it as a refund question.'
    : null
}

export type UnmarkDecision =
  | { ok: false; reason: string }
  | {
      ok: true
      audit: { reason: string }
      /** The settlement row is never deleted: a reversing row of its own kind is appended. */
      ledgerRow: { kind: 'settlement-reversal' }
      keepsBothEvents: true
      /** The state derives again from the remaining facts; overdue returns if the date has passed. */
      stateDerivesFromFacts: true
    }

export function decideUnmark(i: {
  actorIsOwner: boolean
  reauthenticated: boolean
  payState: InvoicePayState
  reason: string
}): UnmarkDecision {
  if (!i.actorIsOwner) return { ok: false, reason: 'only the owner can remove a settlement mark' }
  if (!i.reauthenticated) return { ok: false, reason: 'sign in again to confirm a billing change' }
  if (i.payState !== 'hand-settled')
    return { ok: false, reason: 'only a hand-settled invoice can be unmarked' }
  if (i.reason.trim().length === 0)
    return { ok: false, reason: 'say why the mark is being removed' }
  return {
    ok: true,
    audit: { reason: i.reason.trim() },
    ledgerRow: { kind: 'settlement-reversal' },
    keepsBothEvents: true,
    stateDerivesFromFacts: true,
  }
}
