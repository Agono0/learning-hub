/**
 * A credit balance applied at the next charge (CRB-001 and CRB-002, spec 15.68).
 *
 * The balance is the provider's number. The invoice shows gross, credit applied and net due as three
 * figures, an invoice fully covered by credit is still a real invoice with net due zero, and the ledger
 * carries the application as its own row kind. This module never decides application order: the provider
 * owns it. Amounts are integer minor units.
 */

export interface CreditApplication {
  grossMinor: number
  creditAppliedMinor: number
  netDueMinor: number
  /** A fully covered invoice still has its number and document. */
  fullyCovered: boolean
  remainingBalanceMinor: number
}

/** Show the application the provider reports; refuse figures that do not add up rather than repair them. */
export function creditApplication(i: {
  grossMinor: number
  /** The credit the provider applied to this invoice. */
  appliedMinor: number
  /** The provider's balance before this application. */
  balanceBeforeMinor: number
}): CreditApplication {
  for (const [k, v] of Object.entries(i)) {
    if (!Number.isInteger(v) || v < 0) throw new RangeError(`${k} must be a non-negative integer`)
  }
  if (i.appliedMinor > i.grossMinor)
    throw new RangeError('credit applied cannot exceed the gross charge')
  if (i.appliedMinor > i.balanceBeforeMinor)
    throw new RangeError('credit applied cannot exceed the balance')
  return {
    grossMinor: i.grossMinor,
    creditAppliedMinor: i.appliedMinor,
    netDueMinor: i.grossMinor - i.appliedMinor,
    fullyCovered: i.grossMinor > 0 && i.appliedMinor === i.grossMinor,
    remainingBalanceMinor: i.balanceBeforeMinor - i.appliedMinor,
  }
}

export type LedgerRow =
  | { kind: 'charge'; amountMinor: number }
  | { kind: 'credit-application'; amountMinor: number }
  | { kind: 'payment'; amountMinor: number }

/** The three rows that reconcile charge, credit and payment without arithmetic (rule 5). */
export function ledgerRows(a: CreditApplication): LedgerRow[] {
  const rows: LedgerRow[] = [{ kind: 'charge', amountMinor: a.grossMinor }]
  if (a.creditAppliedMinor > 0)
    rows.push({ kind: 'credit-application', amountMinor: -a.creditAppliedMinor })
  if (a.netDueMinor > 0) rows.push({ kind: 'payment', amountMinor: -a.netDueMinor })
  return rows
}

export interface CreditBalanceView {
  balanceMinor: number
  fetchedAt: string
  sources: { kind: 'credit-note' | 'overpayment'; at: string; amountMinor: number }[]
  /** Always read-only: there is no adjustment control (CRB-001 rule 3). */
  editable: false
  /** A zero balance is shown, plainly (rule 4). */
  zeroLine: string | null
}

export function creditBalanceView(i: {
  balanceMinor: number
  fetchedAt: string
  sources: CreditBalanceView['sources']
}): CreditBalanceView {
  return {
    balanceMinor: i.balanceMinor,
    fetchedAt: i.fetchedAt,
    sources: i.sources,
    editable: false,
    zeroLine: i.balanceMinor === 0 ? '0.00, no held credit' : null,
  }
}
