/**
 * A disputed charge with the buyer's bank (CBK-001 to CBK-003, spec 15.97).
 *
 * What happens when a buyer disputes a charge: the provider's dispute event, the
 * workspace's state while it is open, and the record however it ends.
 *
 * The rules this module holds:
 *
 * - Only the provider's event opens a dispute, never support's say-so (rule 1):
 *   the bank's record is the only one that counts.
 * - While a dispute is open the workspace keeps its entitlements and the amount
 *   is flagged, not clawed back (rule 2): a dispute is a claim, not a verdict.
 * - The owner is told once at opening - amount, invoice link, the provider's
 *   reason category and the response deadline - and not again unless the state
 *   changes (rule 3).
 * - The evidence deadline is stored and shown (rule 4), because missing it
 *   loses by default.
 * - A refund or credit note already in flight is reconciled before evidence is
 *   sent (rule 6): contradicting our own refund is how winnable disputes are
 *   lost.
 * - The charge stays on the ledger with its dispute state and the invoice list
 *   marks it (rule 7).
 * - A second dispute while one is open is recorded and flagged for review
 *   (rule 8): repeat disputes are a fraud signal, not a coincidence.
 */

export const DISPUTE_STATES = ['open', 'won', 'lost', 'withdrawn'] as const
export type DisputeState = (typeof DISPUTE_STATES)[number]

export const DISPUTE_OUTCOMES = ['won', 'lost', 'withdrawn'] as const
export type DisputeOutcome = (typeof DISPUTE_OUTCOMES)[number]

export type DisputeOpenDecision =
  | {
      ok: true
      state: 'open'
      /** Rule 2: entitlements continue; the amount is flagged, not taken back. */
      entitlementsContinue: true
      amountClawedBack: false
      /** Rule 3: one notice, with everything the owner needs to act. */
      notice: {
        to: 'owner'
        once: true
        amountMinor: number
        invoiceNumber: string
        reasonCategory: string
        deadlineOn: string
      }
      /** Rule 4: the deadline is stored and shown on the billing screen. */
      evidence: { deadlineOn: string; shownOnBillingScreen: true; reconcileFirst: boolean }
      /** Rule 7: the charge stays, marked. */
      ledger: { keepsCharge: true; marksDisputed: true }
      invoiceListMarks: true
      /** Rule 8. */
      repeatDisputeFlag: boolean
      event: 'billing.dispute.opened'
    }
  | { ok: false; reason: string }

/** Open a dispute from the provider's event. Nothing else opens one (rule 1). */
export function openDispute(input: {
  source: 'provider' | 'support'
  providerEventId: string | null
  chargeReference: string
  amountMinor: number
  currency: string
  reasonCategory: string
  invoiceNumber: string
  openedOn: string
  evidenceDeadlineOn: string
  /** Disputes already open for this workspace. */
  openDisputeCount: number
  /** A refund request or credit note already in flight for this charge. */
  refundOrCreditInFlight: boolean
}): DisputeOpenDecision {
  if (input.source !== 'provider' || input.providerEventId === null) {
    return {
      ok: false,
      reason:
        "a dispute is opened by the provider's event, not by hand; the bank's record is the one that counts",
    }
  }
  if (!Number.isInteger(input.amountMinor) || input.amountMinor <= 0) {
    return { ok: false, reason: 'the provider did not state a usable disputed amount' }
  }
  if (input.chargeReference.trim() === '') {
    return { ok: false, reason: 'the provider event does not name the charge it disputes' }
  }
  return {
    ok: true,
    state: 'open',
    entitlementsContinue: true,
    amountClawedBack: false,
    notice: {
      to: 'owner',
      once: true,
      amountMinor: input.amountMinor,
      invoiceNumber: input.invoiceNumber,
      reasonCategory: input.reasonCategory,
      deadlineOn: input.evidenceDeadlineOn,
    },
    evidence: {
      deadlineOn: input.evidenceDeadlineOn,
      shownOnBillingScreen: true,
      reconcileFirst: input.refundOrCreditInFlight,
    },
    ledger: { keepsCharge: true, marksDisputed: true },
    invoiceListMarks: true,
    repeatDisputeFlag: input.openDisputeCount > 0,
    event: 'billing.dispute.opened',
  }
}

export type DisputeCloseDecision =
  | {
      ok: true
      state: 'won' | 'lost' | 'withdrawn'
      /** Rule: the money settles honestly, and the record says how. */
      money: 'charge-stands' | 'charge-reversed' | 'charge-reversed-with-credit-note'
      invoiceListMarkCleared: true
      ownerNotified: true
      audit: { action: 'billing.dispute.closed'; outcome: DisputeOutcome }
      event: 'billing.dispute.closed'
    }
  | { ok: false; reason: string }

/**
 * Close a dispute. A loss reverses the charge; when a credit note was already
 * issued for it the close says so rather than reversing twice.
 */
export function closeDispute(input: {
  state: DisputeState
  outcome: DisputeOutcome
  creditNoteAlreadyIssued: boolean
}): DisputeCloseDecision {
  if (input.state !== 'open') {
    return { ok: false, reason: 'that dispute is not open' }
  }
  const money =
    input.outcome === 'lost'
      ? input.creditNoteAlreadyIssued
        ? ('charge-reversed-with-credit-note' as const)
        : ('charge-reversed' as const)
      : ('charge-stands' as const)
  return {
    ok: true,
    state: input.outcome,
    money,
    invoiceListMarkCleared: true,
    ownerNotified: true,
    audit: { action: 'billing.dispute.closed', outcome: input.outcome },
    event: 'billing.dispute.closed',
  }
}

/**
 * What our own operations may send as evidence. The owner is asked for nothing
 * they already gave us (rule 5), and a refund in flight is reconciled first
 * (rule 6).
 */
export function evidencePlan(input: { refundOrCreditInFlight: boolean }): {
  fromOurselves: readonly string[]
  askOwnerFor: readonly string[]
  reconcileRefundFirst: boolean
  blockUntilReconciled: boolean
} {
  return {
    fromOurselves: ['the issued invoice', 'the acceptance record', 'the delivery log'],
    askOwnerFor: [],
    reconcileRefundFirst: input.refundOrCreditInFlight,
    blockUntilReconciled: input.refundOrCreditInFlight,
  }
}
