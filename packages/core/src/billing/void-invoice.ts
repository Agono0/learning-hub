/**
 * Voiding an issued invoice (VOD-001 to VOD-003, spec 15.78).
 *
 * Only an unpaid invoice with no settlement of any kind can be voided, with a required reason by the
 * authenticated owner. A payment attempt in flight or an open refund request blocks it until the facts
 * settle. A void keeps the document (marked VOID), consumes the number, appends a ledger row and tells
 * the billing contact once. Pure.
 */

import type { InvoicePayState } from './pay-state'
import { message, type Message } from '../i18n/message'

export interface VoidInput {
  actorIsOwner: boolean
  reauthenticated: boolean
  invoice: {
    number: string
    payState: InvoicePayState
    hasAnySettlement: boolean
  }
  /** A provider payment attempt that has not settled yet (a settled-failed attempt does not count). */
  attemptInFlight: boolean
  openRefundRequestId: string | null
  reason: string
  /** For a void after a duplicate issue, the surviving invoice's number. */
  survivingInvoiceNumber?: string
}

export type VoidDecision =
  | { ok: false; reason: Message }
  | {
      ok: true
      audit: { reason: string }
      documentKept: true
      documentMark: 'VOID'
      numberConsumed: true
      ledgerRow: { kind: 'void' }
      endsDunning: true
      leavesOpenTotals: true
      mail: { audience: 'billing-contact'; lines: string[] }
    }

export function decideVoid(i: VoidInput): VoidDecision {
  if (!i.actorIsOwner) return { ok: false, reason: message('billing.records.refusal.void-owner') }
  if (!i.reauthenticated)
    return { ok: false, reason: message('billing.records.refusal.void-reauthenticate') }
  if (i.invoice.payState === 'void')
    return { ok: false, reason: message('billing.records.refusal.void-already') }
  if (
    i.invoice.payState === 'paid' ||
    i.invoice.payState === 'hand-settled' ||
    i.invoice.hasAnySettlement
  ) {
    return {
      ok: false,
      reason: message('billing.records.refusal.void-paid'),
    }
  }
  if (i.attemptInFlight) {
    return { ok: false, reason: message('billing.records.refusal.void-in-flight') }
  }
  if (i.openRefundRequestId) {
    return {
      ok: false,
      reason: message('billing.records.refusal.void-refund-open', {
        id: i.openRefundRequestId,
      }),
    }
  }
  if (i.reason.trim().length === 0)
    return { ok: false, reason: message('billing.records.refusal.void-reason') }
  const lines = [
    `Invoice ${i.invoice.number} is void.`,
    'Nothing is owed on it and no action is needed.',
  ]
  if (i.survivingInvoiceNumber) lines.push(`Invoice ${i.survivingInvoiceNumber} is the one to use.`)
  return {
    ok: true,
    audit: { reason: i.reason.trim() },
    documentKept: true,
    documentMark: 'VOID',
    numberConsumed: true,
    ledgerRow: { kind: 'void' },
    endsDunning: true,
    leavesOpenTotals: true,
    mail: { audience: 'billing-contact', lines },
  }
}
