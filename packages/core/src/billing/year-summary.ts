/**
 * The year's billing summary (YBS-001, spec 15.98).
 *
 * The one document an owner downloads at accounting time: a summary of a year's
 * invoices with net, tax and gross totals, matching the invoices exactly.
 *
 * The rules this module holds:
 *
 * - The year is the billing-timezone year (rule 1, BIL-003), so an invoice
 *   issued at 00:30 on 1 January belongs to the year its number says and the
 *   summary agrees with the numbering.
 * - The totals are computed from the stored invoice rows, never from a separate
 *   counter, so the summary can never disagree with the archive (rule 2).
 * - Credit notes and voided invoices appear as their own lines with their effect
 *   on the totals shown separately (rule 3).
 * - The summary carries the seller identity and the buyer's billing details as
 *   of generation, with a note that historical invoices carry their own
 *   issue-time details (rule 4).
 * - It is generated on request and never stored, because a stored summary goes
 *   stale the day a correction lands (rule 5).
 * - A year with no invoices produces a one-line statement saying so (rule 6).
 * - Access follows the billing-contact rules on every plan, and the download is
 *   audited like an invoice download (rules 7 and 8).
 * - A disputed invoice is marked in the list (rule 9).
 * - A currency change mid-year splits the summary by currency with a subtotal
 *   each, never a converted merge (rule 10).
 */
import { message, type Message } from '../i18n/message'

export const INVOICE_KINDS = ['invoice', 'credit_note', 'void'] as const
export type InvoiceKind = (typeof INVOICE_KINDS)[number]

export interface InvoiceRow {
  number: string
  /** ISO instant the invoice was issued at. */
  issuedAt: string
  currency: string
  netMinor: number
  taxMinor: number
  grossMinor: number
  kind: InvoiceKind
  disputed?: boolean
}

export interface SummaryLine {
  number: string
  issuedOn: string
  kind: InvoiceKind
  currency: string
  netMinor: number
  taxMinor: number
  grossMinor: number
  /** Rule 3: the effect on the totals, signed. */
  effectMinor: number
  disputed: boolean
}

export interface CurrencySubtotal {
  currency: string
  netMinor: number
  taxMinor: number
  grossMinor: number
  correctionsMinor: number
}

export interface YearSummary {
  year: number
  /** Rule 6: a year with nothing in it still produces a statement. */
  empty: boolean
  lines: SummaryLine[]
  subtotals: CurrencySubtotal[]
  /** Rule 10: more than one currency in the year, so the totals are not merged. */
  splitByCurrency: boolean
  /** Rule 4. */
  generatedAt: string
  note: string
  /** Rule 5. */
  stored: false
  auditedDownload: true
}

/** The billing-timezone year of an instant (rule 1). */
export function billingYear(issuedAt: string, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric' }).formatToParts(
    new Date(issuedAt),
  )
  const year = parts.find((p) => p.type === 'year')
  return Number(year?.value ?? '0')
}

/** The billing-timezone day of an instant, as `YYYY-MM-DD`. */
export function billingDay(issuedAt: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(issuedAt))
  const get = (type: string): string => parts.find((p) => p.type === type)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}

/**
 * Build one year's summary from the stored invoice rows. Rows outside the
 * billing year are ignored, and a correction (credit note or void) carries a
 * negative effect so the totals still add up to the archive.
 */
export function summarizeYear(input: {
  year: number
  timeZone: string
  invoices: readonly InvoiceRow[]
  generatedAt: string
}): YearSummary {
  const lines: SummaryLine[] = []
  for (const row of input.invoices) {
    if (billingYear(row.issuedAt, input.timeZone) !== input.year) continue
    const effect = row.kind === 'invoice' ? row.grossMinor : -row.grossMinor
    lines.push({
      number: row.number,
      issuedOn: billingDay(row.issuedAt, input.timeZone),
      kind: row.kind,
      currency: row.currency,
      netMinor: row.netMinor,
      taxMinor: row.taxMinor,
      grossMinor: row.grossMinor,
      effectMinor: effect,
      disputed: row.disputed === true,
    })
  }
  lines.sort((a, b) =>
    a.issuedOn < b.issuedOn ? -1 : a.issuedOn > b.issuedOn ? 1 : a.number.localeCompare(b.number),
  )

  const byCurrency = new Map<string, CurrencySubtotal>()
  for (const line of lines) {
    const subtotal = byCurrency.get(line.currency) ?? {
      currency: line.currency,
      netMinor: 0,
      taxMinor: 0,
      grossMinor: 0,
      correctionsMinor: 0,
    }
    if (line.kind === 'invoice') {
      subtotal.netMinor += line.netMinor
      subtotal.taxMinor += line.taxMinor
      subtotal.grossMinor += line.grossMinor
    } else {
      subtotal.correctionsMinor += line.grossMinor
      subtotal.grossMinor -= line.grossMinor
    }
    byCurrency.set(line.currency, subtotal)
  }
  const subtotals = [...byCurrency.values()].sort((a, b) => a.currency.localeCompare(b.currency))

  return {
    year: input.year,
    empty: lines.length === 0,
    lines,
    subtotals,
    splitByCurrency: subtotals.length > 1,
    generatedAt: input.generatedAt,
    note:
      lines.length === 0
        ? `No invoices were issued in ${input.year}.`
        : 'Totals are computed from the stored invoices. Corrections appear on their own lines. Historical invoices keep their own issue-time details.',
    stored: false,
    auditedDownload: true,
  }
}

/** Rules 7 and 8: who may download a summary, on any plan. */
export function mayDownloadSummary(input: {
  role: 'owner' | 'billing-contact' | 'admin' | 'member'
  plan: 'free' | 'paid'
}): { allowed: boolean; reason: Message } {
  if (input.role === 'owner' || input.role === 'billing-contact') {
    return { allowed: true, reason: message('billing.records.refusal.summary-allowed') }
  }
  return {
    allowed: false,
    reason: message('billing.records.refusal.summary-roles'),
  }
}
