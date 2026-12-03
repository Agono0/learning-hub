/**
 * Sales tax on invoices (TAX-001 to TAX-003, spec 15.71).
 *
 * How tax gets onto an invoice, stated and sourced, never invented. There is no
 * billing provider integration in the tree, so the computation is a stated
 * provider seam, and every rule here is about faithful display and honest
 * absence.
 *
 * The rules this module holds:
 *
 * - The three figures (rate, base, amount) come from the provider and are stored
 *   with the invoice, never recomputed by us (rule 1). A tax figure we derive is
 *   a tax figure we defend, and we are not the tax engine.
 * - The invoice names the jurisdiction basis in one plain line (rule 2).
 * - Discount and credit treatment is whatever the provider applied, shown as
 *   applied (rule 3).
 * - If the provider returns no computation for an address it cannot assess, the
 *   invoice says so rather than showing a silent zero (rule 4): "0.00" and "not
 *   assessed" are different facts with different owners.
 */

export interface ProviderTax {
  /** Percent as the provider states it, e.g. 14 for 14%. */
  ratePercent: number
  baseMinor: number
  amountMinor: number
}

export type TaxLineDecision =
  | {
      ok: true
      assessed: true
      ratePercent: number
      baseMinor: number
      amountMinor: number
      basisNote: string
      /** Rule 1: the figures are stored as returned, never recomputed. */
      source: 'provider'
      recomputedByUs: false
      /** Rule 3. */
      discountTreatment: 'as-provider-applied'
    }
  | {
      ok: true
      assessed: false
      basisNote: string
      /** Rule 4: never a silent zero. */
      showsZero: false
      owner: 'provider-address-check'
    }

/** The basis line for an assessed invoice (rule 2). */
export const TAX_BASIS_NOTE = 'Tax for the billing address on file.'

/** The line for an address the provider could not assess (rule 4). */
export const TAX_NOT_ASSESSED_NOTE =
  'Tax was not assessed for this billing address. This is not a zero rate.'

export function taxLine(input: { providerTax: ProviderTax | null }): TaxLineDecision {
  const tax = input.providerTax
  if (tax === null) {
    return {
      ok: true,
      assessed: false,
      basisNote: TAX_NOT_ASSESSED_NOTE,
      showsZero: false,
      owner: 'provider-address-check',
    }
  }
  if (
    !Number.isFinite(tax.ratePercent) ||
    tax.ratePercent < 0 ||
    !Number.isInteger(tax.baseMinor) ||
    !Number.isInteger(tax.amountMinor) ||
    tax.baseMinor < 0 ||
    tax.amountMinor < 0
  ) {
    return {
      ok: true,
      assessed: false,
      basisNote: TAX_NOT_ASSESSED_NOTE,
      showsZero: false,
      owner: 'provider-address-check',
    }
  }
  return {
    ok: true,
    assessed: true,
    ratePercent: tax.ratePercent,
    baseMinor: tax.baseMinor,
    amountMinor: tax.amountMinor,
    basisNote: TAX_BASIS_NOTE,
    source: 'provider',
    recomputedByUs: false,
    discountTreatment: 'as-provider-applied',
  }
}

/**
 * Rule: an address or status change never rewrites an issued invoice. A change
 * takes effect at the next issue, and a past invoice moves only through the
 * correction path.
 */
export function taxChangeEffect(): {
  rewritesIssuedInvoices: false
  appliesFrom: 'next-issue'
  pastChangesPath: 'invoice-corrections'
} {
  return {
    rewritesIssuedInvoices: false,
    appliesFrom: 'next-issue',
    pastChangesPath: 'invoice-corrections',
  }
}
