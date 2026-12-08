/**
 * A payment link on an open invoice (PLK-001 to PLK-003, spec 15.79).
 *
 * The "pay now" path on an invoice that was not auto-charged: a link the
 * recipient opens to pay. The invoice's payment state is derived from facts; the
 * payment link is how a fact gets made when no stored method exists or the charge
 * needs a human.
 *
 * The rules this module holds:
 *
 * - The link is created by the provider for this invoice's exact amount and
 *   currency, never a generic pay page (rule 1): a link where the customer types
 *   the amount is a mismatch generator with a receipt.
 * - The payment page is the provider's, and card handling never touches our
 *   surfaces (rule 2).
 * - The link appears on the invoice screen and in the invoice mail while the
 *   invoice is unpaid (rule 3).
 * - It never appears on settled, void or credited-to-zero invoices (rule 4): a
 *   payable-looking link on a closed invoice collects money that is not owed.
 *
 * Where its wiring is tracked: #8094. The state it names is shared - `pay-state` owns the five
 * members, so the records list, the settlements view, the invoice document and this module cannot
 * answer differently about the same invoice, which is what rule 4 needs before an invoice screen
 * can put a link on one.
 *
 * Its three functions run where a payment provider does: `decidePaymentLink` mints a link for an
 * exact amount, `linkVisibility` decides where that link appears, and `applyLinkPayment` reads the
 * provider's report of a payment. This tree has no provider, and the `invoices` table says so in
 * its own words - "Rows only: this tree has no payment provider, so a row is a record of a charge
 * and never a charge made from the product" - so the wiring point is that integration, and a route
 * in front of this module before then would have no link to return. It does not ship before the
 * 30-day price notice is confirmed (#8009 item 3).
 */

import type { InvoicePayState } from './pay-state'

// The state and its five members live in `pay-state` since #8083: one rule, one home, so this
// module's rules and the screens that read the same invoice cannot answer differently.
export type { InvoicePayState } from './pay-state'

export type PaymentLinkDecision =
  | {
      ok: true
      /** Rule 1: the link is bound to this invoice's exact amount and currency. */
      link: {
        invoiceNumber: string
        amountMinor: number
        currency: string
        providerHosted: true
      }
      shownOnInvoiceScreen: true
      includedInInvoiceMail: true
      /** Rule 2. */
      cardFieldsOnOurSurface: false
      createsCharge: false
    }
  | { ok: false; reason: string }

/**
 * Whether an invoice may carry a payment link, and for how much. A zero-amount
 * invoice has nothing to pay, and a closed invoice must never look payable.
 */
export function decidePaymentLink(input: {
  invoiceNumber: string
  payState: InvoicePayState
  amountMinor: number
  currency: string
}): PaymentLinkDecision {
  if (input.payState !== 'unpaid') {
    return {
      ok: false,
      reason:
        input.payState === 'void'
          ? 'this invoice is void; there is nothing to pay'
          : 'this invoice is already settled',
    }
  }
  if (!Number.isInteger(input.amountMinor) || input.amountMinor <= 0) {
    return { ok: false, reason: 'an invoice with nothing left to pay carries no payment link' }
  }
  if (input.currency.trim() === '') {
    return { ok: false, reason: 'a payment link needs the invoice currency' }
  }
  return {
    ok: true,
    link: {
      invoiceNumber: input.invoiceNumber,
      amountMinor: input.amountMinor,
      currency: input.currency,
      providerHosted: true,
    },
    shownOnInvoiceScreen: true,
    includedInInvoiceMail: true,
    cardFieldsOnOurSurface: false,
    createsCharge: false,
  }
}

/**
 * A provider webhook reports a payment for a link. The link's own amount must
 * match the invoice: a mismatch is flagged rather than applied, because a short
 * payment that silently settles is a reconciliation call next month.
 */
export function applyLinkPayment(input: {
  invoiceNumber: string
  invoiceAmountMinor: number
  paidAmountMinor: number
  currency: string
  invoiceCurrency: string
}): { ok: true; settlesInvoice: true; payState: 'paid' } | { ok: false; reason: string } {
  if (input.currency !== input.invoiceCurrency) {
    return {
      ok: false,
      reason: `the payment is in ${input.currency} and the invoice in ${input.invoiceCurrency}`,
    }
  }
  if (input.paidAmountMinor !== input.invoiceAmountMinor) {
    return {
      ok: false,
      reason: `the payment of ${input.paidAmountMinor} does not match the invoice's ${input.invoiceAmountMinor}; flag it rather than settling`,
    }
  }
  return { ok: true, settlesInvoice: true, payState: 'paid' }
}

/**
 * Rule 3: the mail and the screen show the link under the same condition, so the
 * recipient never has to go hunting and never sees a dead link.
 */
export function linkVisibility(input: { payState: InvoicePayState; amountMinor: number }): {
  onScreen: boolean
  inMail: boolean
} {
  const open = input.payState === 'unpaid' && input.amountMinor > 0
  return { onScreen: open, inMail: open }
}
