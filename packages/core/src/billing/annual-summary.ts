/**
 * The year's billing summary (YBS-001, spec 15.98).
 *
 * The one document an owner downloads at accounting time: a year's invoices with net, tax and
 * gross totals that match the invoices exactly.
 *
 * The rules this module holds:
 *
 * - The year is the billing-timezone year, so an invoice issued at 00:30 on January 1 belongs
 *   to the year its number says (YBS-001 rule 1).
 * - Totals come from the stored invoice rows, never a separate counter (rule 2); credit notes
 *   and voided invoices appear with their effect as separate lines (rule 3); a dispute is
 *   marked (rule 9).
 * - A currency change mid-year splits the summary by currency with a subtotal each, never a
 *   converted merge (rule 10).
 * - A year with no invoices says so in one line (rule 6), and access is the owner and the
 *   billing contacts on any plan, with the download audited (rules 7 and 8).
 */

export interface SummaryInvoice {
  number: string
  issuedAt: string
  currency: string
  netMinor: number
  taxMinor: number
  grossMinor: number
  kind: 'invoice' | 'credit_note' | 'voided'
  disputeOpen?: boolean
}

export interface SummaryLine {
  number: string
  date: string
  currency: string
  net: string
  tax: string
  gross: string
  kind: SummaryInvoice['kind']
  disputeOpen: boolean
}

export interface CurrencySubtotal {
  currency: string
  net: string
  tax: string
  gross: string
  invoiceCount: number
}

/** YBS-001 rule 1: the year an invoice belongs to, read in the billing timezone. */
export function billingYear(input: { issuedAt: string; billingTimezone: string }): number {
  return Number(
    new Intl.DateTimeFormat('en-US', { timeZone: input.billingTimezone, year: 'numeric' }).format(
      new Date(input.issuedAt),
    ),
  )
}

function money(minor: number, currency: string): string {
  return `${(minor / 100).toFixed(2)} ${currency}`
}

export type Summary =
  | {
      ok: true
      year: number
      lines: SummaryLine[]
      subtotals: CurrencySubtotal[]
      splitByCurrency: boolean
      emptyLine: string | null
      accessNote: string
    }
  | { ok: false; reason: string }

/** YBS-001 rules 1 to 10: the roll-up, from the stored rows. */
export function buildSummary(input: {
  year: number
  billingTimezone: string
  invoices: readonly SummaryInvoice[]
  actorRole: string
}): Summary {
  if (input.actorRole !== 'owner' && input.actorRole !== 'billing') {
    return { ok: false, reason: 'The year summary is for the owner and the billing contacts.' }
  }
  const inYear = input.invoices.filter(
    (invoice) =>
      billingYear({ issuedAt: invoice.issuedAt, billingTimezone: input.billingTimezone }) ===
      input.year,
  )
  if (inYear.length === 0) {
    return {
      ok: true,
      year: input.year,
      lines: [],
      subtotals: [],
      splitByCurrency: false,
      emptyLine: `No invoices were issued in ${input.year}.`,
      accessNote: 'Available to the owner and the billing contacts, on any plan.',
    }
  }
  const lines: SummaryLine[] = inYear.map((invoice) => ({
    number: invoice.number,
    date: invoice.issuedAt.slice(0, 10),
    currency: invoice.currency,
    net: money(invoice.netMinor, invoice.currency),
    tax: money(invoice.taxMinor, invoice.currency),
    gross: money(invoice.grossMinor, invoice.currency),
    kind: invoice.kind,
    disputeOpen: invoice.disputeOpen === true,
  }))
  const currencies = [...new Set(inYear.map((invoice) => invoice.currency))]
  const subtotals: CurrencySubtotal[] = currencies.map((currency) => {
    const rows = inYear.filter((invoice) => invoice.currency === currency)
    return {
      currency,
      net: money(
        rows.reduce((sum, row) => sum + row.netMinor, 0),
        currency,
      ),
      tax: money(
        rows.reduce((sum, row) => sum + row.taxMinor, 0),
        currency,
      ),
      gross: money(
        rows.reduce((sum, row) => sum + row.grossMinor, 0),
        currency,
      ),
      invoiceCount: rows.length,
    }
  })
  return {
    ok: true,
    year: input.year,
    lines,
    subtotals,
    splitByCurrency: currencies.length > 1,
    emptyLine: null,
    accessNote: 'Available to the owner and the billing contacts, on any plan.',
  }
}

/** YBS-001 rules 3 and 9: corrections and disputes are visible lines, not silent adjustments. */
export function correctionLines(input: { invoices: readonly SummaryInvoice[] }): readonly string[] {
  return input.invoices
    .filter((invoice) => invoice.kind !== 'invoice' || invoice.disputeOpen)
    .map((invoice) =>
      invoice.disputeOpen
        ? `${invoice.number}: disputed, shown at its issued amounts`
        : `${invoice.number}: ${invoice.kind === 'credit_note' ? 'credit note' : 'voided invoice'}, shown with its effect on the totals`,
    )
}

/** YBS-001 rules 5 and 7: generated on request, never stored, and the download is audited. */
export function generation(input: { actorId: string; year: number; at: string }): {
  stored: false
  audit: Record<string, unknown>
  line: string
} {
  return {
    stored: false,
    audit: {
      actor: input.actorId,
      action: 'billing.summary.downloaded',
      year: input.year,
      at: input.at,
    },
    line: 'The summary is generated when you ask for it and never stored, because a stored summary goes stale the day a correction lands.',
  }
}
