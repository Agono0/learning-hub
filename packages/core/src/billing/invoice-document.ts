/**
 * The invoice as a document (spec 15: BIL-001, INL-001 to INL-003, SEL-001 to SEL-003, INR-003).
 *
 * The decision, stated once: the document is an HTML page the browser prints or saves as PDF, built on
 * the server from the stored record. This tree has no PDF writer and no mail transport, and a second
 * invoice model would be a second place for a total to go wrong, so this module renders the rows that
 * are already stored and adds a layout and a page size, never a rule.
 *
 * What this module will not do:
 *
 * - It never recomputes. Net, tax and total are the stored figures, printed as given. The one check
 *   it makes is that the stored figures agree with each other (net plus tax is the total, and the
 *   lines of an invoice add up to its net); a record that disagrees with itself is refused with the
 *   word "inconsistent" rather than quietly corrected, because a document that prints a repaired
 *   total is a document nobody issued.
 * - It never renders without a complete seller block. An invoice that does not say who charges is
 *   not a valid document (SEL-001 rule 3), so the refusal happens before any markup exists.
 * - It never prints a rate, a credit or a language the row does not carry. The tax rate, the credit
 *   applied and the language chosen at issue are not stored on the row, so the document shows the tax
 *   amount and the total only, and the language is the caller's (the workspace's own, by default).
 *
 * The customer's own words (seller block, line descriptions, buyer reference) go in verbatim and are
 * escaped for the page, never translated (INL-001 rule 4).
 */

import type { InvoicePayState } from './pay-state'
import { message, type Message } from '../i18n/message'
import { billingDay } from './year-summary'
import { INVOICE_LABELS, LANGUAGE_FOOTER, type InvoiceLanguage } from './invoice-language'
import { sellerBlock, type SellerIdentity } from './seller-identity'

/** The stored row, with the pay state the screen already derives from it. */
export interface DocumentRecord {
  number: string
  kind: 'invoice' | 'credit_note' | 'voided'
  currency: string
  netMinor: number
  taxMinor: number
  totalMinor: number
  /** As `deriveInvoicePayState` names it; the document prints a label for void and paid only. */
  payState: InvoicePayState
  issuedAt: string
  dueAt: string | null
  periodStart: string
  periodEnd: string
  buyerReference: string | null
}

/** One stored line. */
export interface DocumentLine {
  description: string
  quantity: number
  amountMinor: number
}

export interface DocumentSource {
  record: DocumentRecord
  lines: readonly DocumentLine[]
  seller: Partial<SellerIdentity>
  /** Who is billed: the name the workspace goes by and the billing contact's address. */
  buyer: { name: string; email: string }
  language: InvoiceLanguage
  timeZone: string
}

export interface DocumentView {
  language: InvoiceLanguage
  direction: 'ltr' | 'rtl'
  title: string
  number: string
  stateLabel: string | null
  issuedOn: string
  dueOn: string | null
  period: string
  seller: SellerIdentity
  buyer: { name: string; email: string }
  buyerReference: string | null
  currency: string
  lines: readonly { description: string; quantity: number; amount: string }[]
  net: string
  tax: string
  total: string
  footer: string
  labels: Readonly<Record<string, string>>
}

export type DocumentDecision =
  { ok: true; view: DocumentView } | { ok: false; reasons: Message[]; inconsistent: boolean }

/**
 * Labels this document needs beyond the ones `invoice-language` already owns. They are the invoice's
 * own words, so they live beside it per language and not in the app catalog: an Arabic invoice for an
 * English-reading owner stays Arabic.
 */
const EXTRA_LABELS: Readonly<Record<InvoiceLanguage, Record<string, string>>> = {
  en: {
    credit_note: 'Credit note',
    seller: 'From',
    buyer: 'Billed to',
    period: 'Period',
    reference: 'Your reference',
    quantity: 'Qty',
    amount: 'Amount',
    registration: 'Registration',
    contact: 'Contact',
    record_only: 'A record of a charge made outside this product. Nothing is collected here.',
  },
  ar: {
    credit_note: 'إشعار دائن',
    seller: 'من',
    buyer: 'الفاتورة إلى',
    period: 'الفترة',
    reference: 'مرجعكم',
    quantity: 'الكمية',
    amount: 'المبلغ',
    registration: 'رقم التسجيل',
    contact: 'التواصل',
    record_only: 'سجل لرسوم تمت خارج هذا المنتج. لا يُحصَّل أي مبلغ هنا.',
  },
}

/** Whole minor units as a plain figure with two decimals and a thousands separator. Integer math only. */
export function documentAmount(minor: number): string {
  const negative = minor < 0
  const abs = Math.abs(minor)
  const major = Math.trunc(abs / 100)
  const cents = String(abs % 100).padStart(2, '0')
  const grouped = String(major).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `${negative ? '-' : ''}${grouped}.${cents}`
}

/**
 * Decides whether the stored record can be printed, and if so builds the view the page renders.
 * Every refusal names what is wrong and nothing is partially produced.
 */
export function decideDocument(source: DocumentSource): DocumentDecision {
  const reasons: Message[] = []
  const seller = sellerBlock({ configured: source.seller })
  if (!seller.ok) reasons.push(seller.reason)

  const { record, lines } = source
  let inconsistent = false
  if (lines.length === 0) {
    reasons.push(message('billing.documents.refusal.no-lines', { number: record.number }))
    inconsistent = true
  }
  if (record.netMinor + record.taxMinor !== record.totalMinor) {
    reasons.push(message('billing.documents.refusal.inconsistent', { number: record.number }))
    inconsistent = true
  }
  // A credit note's one line is the corrected position, not a slice of the original net, so only an
  // invoice's lines are held to its net.
  if (record.kind === 'invoice' && lines.length > 0) {
    const sum = lines.reduce((n, line) => n + line.amountMinor, 0)
    if (sum !== record.netMinor) {
      reasons.push(message('billing.documents.refusal.lines-disagree', { number: record.number }))
      inconsistent = true
    }
  }
  if (reasons.length > 0 || !seller.ok) return { ok: false, reasons, inconsistent }

  const labels = { ...INVOICE_LABELS[source.language], ...EXTRA_LABELS[source.language] }
  const stateLabel =
    record.payState === 'void'
      ? (labels.void ?? null)
      : record.payState === 'paid'
        ? (labels.paid ?? null)
        : null
  return {
    ok: true,
    view: {
      language: source.language,
      direction: source.language === 'ar' ? 'rtl' : 'ltr',
      title: record.kind === 'credit_note' ? (labels.credit_note ?? '') : (labels.invoice ?? ''),
      number: record.number,
      stateLabel,
      issuedOn: billingDay(record.issuedAt, source.timeZone),
      dueOn: record.dueAt === null ? null : billingDay(record.dueAt, source.timeZone),
      period: `${record.periodStart} - ${record.periodEnd}`,
      seller: seller.block,
      buyer: source.buyer,
      buyerReference: record.buyerReference,
      currency: record.currency,
      lines: lines.map((line) => ({
        description: line.description,
        quantity: line.quantity,
        amount: documentAmount(line.amountMinor),
      })),
      net: documentAmount(record.netMinor),
      tax: documentAmount(record.taxMinor),
      total: documentAmount(record.totalMinor),
      footer: `${labels.record_only ?? ''} ${LANGUAGE_FOOTER[source.language]}`.trim(),
      labels,
    },
  }
}

const ESCAPES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

/** Escapes text for HTML. Everything a customer typed passes through here exactly once. */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => ESCAPES[char] ?? char)
}

/**
 * One self-contained printable page: no script, no remote font, no remote image, so it renders the
 * same offline, in the native shell and on paper. A4 with a print margin, and a figure column that
 * stays left-to-right inside an Arabic page so a number never reads reversed.
 */
export function renderDocumentHtml(view: DocumentView): string {
  const l = view.labels
  const e = escapeHtml
  const rows = view.lines
    .map(
      (line) =>
        `<tr><td><bdi>${e(line.description)}</bdi></td><td class="num">${line.quantity}</td>` +
        `<td class="num"><bdi dir="ltr">${e(line.amount)}</bdi></td></tr>`,
    )
    .join('\n')
  const reference =
    view.buyerReference === null
      ? ''
      : `<p><span class="k">${e(l.reference ?? '')}</span> <bdi dir="ltr">${e(view.buyerReference)}</bdi></p>`
  const due =
    view.dueOn === null
      ? ''
      : `<p><span class="k">${e(l.due ?? '')}</span> <bdi dir="ltr">${e(view.dueOn)}</bdi></p>`
  const state = view.stateLabel === null ? '' : `<p class="state">${e(view.stateLabel)}</p>`
  return `<!doctype html>
<html lang="${view.language}" dir="${view.direction}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(view.title)} ${e(view.number)}</title>
<style>
@page { size: A4; margin: 18mm; }
* { box-sizing: border-box; }
body { margin: 0; padding: 24px; font: 14px/1.5 system-ui, "Segoe UI", Tahoma, sans-serif; color: #1a1a1a; background: #fff; }
main { max-width: 720px; margin: 0 auto; }
header { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 16px; border-bottom: 2px solid #1a1a1a; padding-bottom: 12px; }
h1 { margin: 0; font-size: 26px; }
.number { font-family: ui-monospace, Consolas, monospace; font-size: 16px; }
.state { display: inline-block; margin: 6px 0 0; padding: 2px 10px; border: 2px solid #a32020; color: #a32020; font-weight: 700; text-transform: uppercase; }
.parties { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin: 20px 0; }
.parties h2 { margin: 0 0 4px; font-size: 12px; text-transform: uppercase; letter-spacing: .06em; color: #555; }
.parties p { margin: 0; white-space: pre-line; overflow-wrap: anywhere; }
.k { color: #555; }
table { width: 100%; border-collapse: collapse; margin-top: 8px; }
th, td { padding: 8px 6px; border-bottom: 1px solid #d4d4d4; text-align: start; vertical-align: top; overflow-wrap: anywhere; }
th { font-size: 12px; text-transform: uppercase; letter-spacing: .05em; color: #555; }
.num { text-align: end; white-space: nowrap; }
.totals { margin: 14px 0 0 auto; width: 300px; max-width: 100%; }
.totals div { display: flex; justify-content: space-between; padding: 4px 6px; }
.totals .grand { border-top: 2px solid #1a1a1a; font-weight: 700; font-size: 16px; }
footer { margin-top: 28px; padding-top: 10px; border-top: 1px solid #d4d4d4; font-size: 12px; color: #555; }
@media (max-width: 520px) { .parties { grid-template-columns: 1fr; } }
@media print { body { padding: 0; } }
</style>
</head>
<body>
<main>
<header>
<div><h1>${e(view.title)}</h1><div class="number"><bdi dir="ltr">${e(view.number)}</bdi></div>${state}</div>
<div><p><span class="k">${e(l.issued ?? '')}</span> <bdi dir="ltr">${e(view.issuedOn)}</bdi></p>${due}<p><span class="k">${e(l.period ?? '')}</span> <bdi dir="ltr">${e(view.period)}</bdi></p>${reference}</div>
</header>
<section class="parties">
<div><h2>${e(l.seller ?? '')}</h2><p><bdi><strong>${e(view.seller.legalName)}</strong></bdi></p><p><bdi>${e(view.seller.address)}</bdi></p><p>${e(l.registration ?? '')}: <bdi dir="ltr">${e(view.seller.registration)}</bdi></p><p>${e(l.contact ?? '')}: <bdi dir="ltr">${e(view.seller.contact)}</bdi></p></div>
<div><h2>${e(l.buyer ?? '')}</h2><p><bdi><strong>${e(view.buyer.name)}</strong></bdi></p><p><bdi dir="ltr">${e(view.buyer.email)}</bdi></p></div>
</section>
<table>
<thead><tr><th>${e(l.description ?? '')}</th><th class="num">${e(l.quantity ?? '')}</th><th class="num">${e(l.amount ?? '')} (${e(view.currency)})</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
<section class="totals">
<div><span>${e(l.net ?? '')}</span><bdi dir="ltr">${e(view.net)}</bdi></div>
<div><span>${e(l.tax ?? '')}</span><bdi dir="ltr">${e(view.tax)}</bdi></div>
<div class="grand"><span>${e(l.total ?? '')} (${e(view.currency)})</span><bdi dir="ltr">${e(view.total)}</bdi></div>
</section>
<footer>${e(view.footer)}</footer>
</main>
</body>
</html>
`
}

/** The file name a download carries: the number, made safe for a file system, and nothing else. */
export function documentFileName(number: string): string {
  const safe = number.replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '')
  return `${safe === '' ? 'invoice' : safe}.html`
}
