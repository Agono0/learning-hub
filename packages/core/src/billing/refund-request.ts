/**
 * Refund requests and their decisions (RFD-001 to RFD-003, spec 15.66).
 *
 * A request is a recorded act on a paid or hand-settled invoice: one open request per invoice, a reason, an
 * optional partial amount, and no state change by itself. An approval refunds once, never more than the
 * charge, and touches nothing else; a refusal carries a reason and stays on the record. Pure; money moves
 * through the provider elsewhere. Amounts are integer minor units.
 */

import type { InvoicePayState } from './payment-links'

/**
 * The invoice's payment state is `payment-links`' five-member one, imported rather than restated: two
 * declarations of the same name in one directory is how `credited-zero` went missing from this file's
 * copy, and an invoice credited to zero is not a state a refund may be filed against.
 */
export type { InvoicePayState }

export type RefundState = 'open' | 'approved' | 'refused'

export interface RefundRequestRecord {
  id: string
  invoiceId: string
  state: RefundState
  reason: string
  /** Null means the full charge. */
  requestedMinor: number | null
  /** For a refused request: the reason it was refused, so a re-ask can state a new one. */
  refusalReason?: string
  /** The reason text of an earlier request, kept for the "new reason" rule. */
  previousReasons?: readonly string[]
}

export const REFUND_REASON_MAX = 1000

export type FileDecision = { ok: true; audit: true } | { ok: false; reason: string }

export function decideFileRefundRequest(i: {
  invoice: { id: string; payState: InvoicePayState; chargedMinor: number }
  existing: readonly RefundRequestRecord[]
  reason: string
  requestedMinor: number | null
}): FileDecision {
  const reason = i.reason.trim()
  if (reason.length === 0) return { ok: false, reason: 'say why you are asking for a refund' }
  if (reason.length > REFUND_REASON_MAX)
    return { ok: false, reason: `the reason is at most ${REFUND_REASON_MAX} characters` }
  if (i.invoice.payState !== 'paid' && i.invoice.payState !== 'hand-settled') {
    return { ok: false, reason: 'only a paid or hand-settled invoice can carry a refund request' }
  }
  const mine = i.existing.filter((r) => r.invoiceId === i.invoice.id)
  const open = mine.find((r) => r.state === 'open')
  if (open) return { ok: false, reason: `request ${open.id} is already open on this invoice` }
  if (i.requestedMinor !== null) {
    if (!Number.isInteger(i.requestedMinor) || i.requestedMinor <= 0) {
      return { ok: false, reason: 'a partial amount must be a positive whole amount' }
    }
    if (i.requestedMinor > i.invoice.chargedMinor) {
      return { ok: false, reason: 'a refund cannot be larger than the charge' }
    }
  }
  const refused = mine.filter((r) => r.state === 'refused')
  if (refused.length > 0) {
    const seen = new Set(
      mine
        .flatMap((r) => [r.reason, ...(r.previousReasons ?? [])])
        .map((s) => s.trim().toLowerCase()),
    )
    if (seen.has(reason.toLowerCase())) {
      return { ok: false, reason: 'after a refusal, a new request needs a new reason' }
    }
  }
  return { ok: true, audit: true }
}

export type ApproveDecision =
  | { ok: false; reason: string }
  | {
      ok: true
      refundMinor: number
      partial: boolean
      /** The provider call runs exactly once, keyed so a retry cannot double it. */
      idempotencyKey: string
      /** A hand-settled invoice needs no provider step; the decision says so. */
      providerStep: boolean
      newInvoiceState: 'refunded' | 'partially-refunded'
      /** The refund is appended to the ledger; nothing is rewritten. */
      ledgerRow: { kind: 'refund'; amountMinor: number }
      /** Nothing else changes (rule 5). */
      touchesSubscription: false
      touchesDocument: false
    }

export function decideApproveRefund(i: {
  request: RefundRequestRecord
  invoice: { payState: InvoicePayState; chargedMinor: number; alreadyRefundedMinor: number }
  approvedMinor: number | null
}): ApproveDecision {
  if (i.request.state !== 'open')
    return { ok: false, reason: 'only an open request can be approved' }
  const remaining = i.invoice.chargedMinor - i.invoice.alreadyRefundedMinor
  const amount = i.approvedMinor ?? i.request.requestedMinor ?? remaining
  if (!Number.isInteger(amount) || amount <= 0)
    return { ok: false, reason: 'the refund must be a positive whole amount' }
  if (amount > remaining)
    return { ok: false, reason: 'a refund cannot be larger than what is left of the charge' }
  // The invoice is fully refunded when nothing of the charge is left after this one, which is the
  // remainder - not only when it is the first refund. The old form also required
  // `alreadyRefundedMinor === 0`, so a second refund that cleared the rest reported itself partial and
  // left the invoice saying `partially-refunded` with nothing left to refund.
  const full = amount === remaining
  return {
    ok: true,
    refundMinor: amount,
    partial: !full,
    idempotencyKey: `refund:${i.request.invoiceId}:${i.request.id}`,
    providerStep: i.invoice.payState === 'paid',
    newInvoiceState: full ? 'refunded' : 'partially-refunded',
    ledgerRow: { kind: 'refund', amountMinor: -amount },
    touchesSubscription: false,
    touchesDocument: false,
  }
}

export type RefuseDecision =
  | { ok: false; reason: string }
  | { ok: true; audit: true; notify: 'billing-contact'; invoiceUnchanged: true; keepsRecord: true }

export function decideRefuseRefund(i: {
  request: RefundRequestRecord
  reason: string
}): RefuseDecision {
  if (i.request.state !== 'open')
    return { ok: false, reason: 'only an open request can be refused' }
  if (i.reason.trim().length === 0)
    return { ok: false, reason: 'a refusal needs a reason written for the owner' }
  return {
    ok: true,
    audit: true,
    notify: 'billing-contact',
    invoiceUnchanged: true,
    keepsRecord: true,
  }
}

/** Only retries on stated transient failures keep the same key (RFD-002 rule 2). */
export const REFUND_TRANSIENT_FAILURES = [
  'timeout',
  'rate-limited',
  'provider-unavailable',
] as const

export function mayRetryRefund(failure: string): boolean {
  return (REFUND_TRANSIENT_FAILURES as readonly string[]).includes(failure)
}
