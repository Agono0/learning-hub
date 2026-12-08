/**
 * An invoice's payment state, in one place (BIL-001, MKP-002 rule 3, PLK-004).
 *
 * Five states, derived from facts and never set by hand: `paid` when the provider said so,
 * `hand-settled` when the owner recorded the money, `void` when the row is closed or is not an
 * invoice at all, `credited-zero` when credit covers the whole gross, and `unpaid` otherwise.
 *
 * This module exists because one rule had three copies and they already disagreed (#8083):
 * `invoiceSettlementState` in `packages/db/src/repos/invoice-settlements.ts`, `recordPayState` in
 * `records.ts` and `payStateOf` in the invoice document source each derived the state from the same
 * facts and answered differently for a credit note - void in the settlements view, unpaid in the
 * records list. A state two screens derive differently is two states, and a money screen cannot
 * afford that. One answer, one function, three callers.
 *
 * `credited-zero` is the member the copies lost. It is not `paid`, because no money arrived, and it
 * is not `unpaid`, because nothing is due. An invoice covered by credit needs its own answer, and
 * rule 4 of `payment-links` depends on it: a payable-looking link on a covered invoice collects
 * money that is not owed.
 */

export const INVOICE_PAY_STATES = [
  'unpaid',
  'paid',
  'hand-settled',
  'void',
  'credited-zero',
] as const
export type InvoicePayState = (typeof INVOICE_PAY_STATES)[number]

/** The facts every surface that names a pay state has, whichever table it read them from. */
export interface PayStateFacts {
  /** The stored kind. Anything that is not an `invoice` row is not payable, whatever its status. */
  kind: string
  /** The stored status; it carries the hand mark and the void. */
  status: string
  /** The provider's fact that the invoice is paid; null while unpaid. */
  paidAt: string | null
  /**
   * True when a settlement row says the owner recorded the money. Callers that read only the row
   * leave it out and the status answers instead: both are records of the same act, and the writer
   * sets them together.
   */
  handSettled?: boolean
  /** Gross, tax included: what the invoice asks for before any credit. */
  totalMinor: number
  /** The credit the provider applied to this invoice, in minor units. */
  creditAppliedMinor: number
}

/**
 * The one derivation. The order is stated here so a caller cannot pick its own: a row that is not an
 * invoice, then the provider's payment, then a void, then the hand mark, then credit covering the
 * gross, then unpaid.
 */
export function deriveInvoicePayState(facts: PayStateFacts): InvoicePayState {
  if (facts.kind !== 'invoice') return 'void'
  if (facts.paidAt !== null) return 'paid'
  if (facts.status === 'void') return 'void'
  if (facts.handSettled ?? facts.status === 'hand-settled') return 'hand-settled'
  if (facts.totalMinor > 0 && facts.creditAppliedMinor >= facts.totalMinor) return 'credited-zero'
  return 'unpaid'
}
