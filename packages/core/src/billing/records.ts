/**
 * The billing records screen (spec 15: BIL-001, IVL-001, NUM-001, OTC-001, PON-001, TAX-001,
 * CRB-001, INL-001, SEL-001, MLL-001, RCP-001, RPL-001, CEX-001, BIX-001, YBS-001, BRR-001,
 * RET-001, VOD-001, CRN-001, INR-001, PMT-001, BCT-001, CUR-001, PLC-001).
 *
 * This tree has no payment provider: invoices here are records of money that moved elsewhere. So the
 * screen has two jobs and this module holds the rules for both. It issues a record - the number, the
 * lines, the tax the provider assessed, the credit it applied, the buyer's own reference and the
 * language the document is written in - and it states, for every other billing rule, what is true on
 * this workspace today. Where a rule needs a provider that is not connected, the answer is that
 * module's own refusal, in its own words, rather than a screen that pretends the capability exists.
 *
 * Everything here is pure: the handler reads rows and settings, this module decides, and the caller
 * stores. Nothing in this file invents a price, a tax rate, a credit balance or a send: a figure the
 * provider owns is passed in and printed as given.
 */

import { deriveInvoicePayState, type InvoicePayState } from './pay-state'
import {
  DEFAULT_PAD_WIDTH,
  formatInvoiceNumber,
  issueYear,
  nextSequence,
  parseInvoiceNumber,
  unexplainedGaps,
  type GapRecord,
} from './invoice-numbering'
import {
  makeOneOffLine,
  oneOffTotalMinor,
  recurringTotalMinor,
  type InvoiceLine as OneOffLine,
} from './one-off-charge'
import { normalizeReference, referenceOnDocument } from './buyer-reference'
import { taxLine, type ProviderTax } from './sales-tax'
import { exemptionTaxLine, type ExemptionState } from './tax-exemption'
import { creditApplication } from './credit-application'
import { INVOICE_LANGUAGES, invoiceCopy, resolveInvoiceLanguage } from './invoice-language'
import { checkTaxId, invoiceRecipients, whoIsBilledLine, type BillingContacts } from './contacts'
import { message, type Message } from '../i18n/message'
import { sellerBlock, type SellerIdentity } from './seller-identity'
import { mailLanguageNote, resolveMailLanguage } from './mail-language'
import { recipientsForInvoice, type ExtraRecipient } from './recipients'
import { answererView, billingFooter, queueOwnership } from './replies'
import { replyHeaderFor, replyQueueRunbook } from './reply-address'
import { currencyWindowNote, decideCurrencyChange } from './currency-change'
import { askCopy, askForPlanChange } from './plan-change-request'
import { buildLedgerCsv, ledgerAccess, type MoneyEvent } from './ledger-export'
import {
  summarizeYear,
  mayDownloadSummary,
  type InvoiceRow as YearInvoiceRow,
  billingDay,
} from './year-summary'
import { keepUntil } from './record-retention'
import { retentionMaySelect, retentionPassDecision } from './billing-retention'
import { decideVoid } from './void-invoice'
import { CORRECTION_REASONS, issueCorrection, type CorrectionReason } from './correction'
import {
  ARCHIVE_PERIOD_PRESETS,
  buildManifest,
  decideArchiveRequest,
  type ArchiveInvoice,
  type ArchivePeriodPreset,
} from './invoice-archive'
import {
  MAIL_TRANSPORT_CONNECTED,
  decideResend,
  deliveryRow,
  deliveryWording,
  type InvoiceSend,
} from './invoice-delivery'
import { methodRow, METHOD_NEVER_SHOWS, type MethodDisplay } from './payment-method'

/** One stored invoice row, as the list and the summary already read it. */
export interface StoredRecord {
  id: string
  number: string
  kind: 'invoice' | 'credit_note' | 'void'
  currency: string
  netMinor: number
  taxMinor: number
  totalMinor: number
  /** The credit the provider applied to this invoice, in minor units (#8083). */
  creditAppliedMinor: number
  status: string
  issuedAt: string
  dueAt: string | null
  paidAt: string | null
  buyerReference: string | null
  disputeOpen: boolean
}

/** What the handler knows about the workspace that the rules below need. */
export interface RecordsInput {
  workspaceId: string
  /** The caller's role in the workspace, already resolved from their seat. */
  role: 'owner' | 'admin' | 'member'
  currency: string
  timeZone: string
  /** Today in the billing timezone, as YYYY-MM-DD. */
  today: string
  /** Now, as an ISO instant. */
  now: string
  records: readonly StoredRecord[]
  buyerReference: string | null
  invoiceLanguage: string | null
  mailLanguage: string | null
  /** The seller block from configuration; an empty field refuses an issue (SEL-001). */
  seller: Partial<SellerIdentity>
  /** The seller jurisdiction whose retention period applies, e.g. "EG". */
  jurisdiction: string
  plan: 'free' | 'paid'
  /** The workspace's display language, which the invoice language defaults to. */
  displayLanguage: 'en' | 'ar'
  contacts: BillingContacts
  extras: readonly ExtraRecipient[]
  /** The mail path's own record of sends; empty when nothing has been mailed. */
  sends: readonly InvoiceSend[]
  /** The stored payment method, when a provider reported one. */
  method: MethodDisplay | null
  /** The provider's credit balance for this workspace, in minor units. */
  creditBalanceMinor: number
}

/**
 * The payment state of one record, from the facts on it. A hand settlement is a payment the owner
 * recorded; it is not the same fact as a provider charge, and the two are named apart everywhere
 * (IDO-001, PMT-001).
 */
export function recordPayState(record: StoredRecord): InvoicePayState {
  return deriveInvoicePayState({
    kind: record.kind,
    status: record.status,
    paidAt: record.paidAt,
    totalMinor: record.totalMinor,
    creditAppliedMinor: record.creditAppliedMinor,
  })
}

/** The next number for this workspace: per workspace, monotone, continuing across a year rollover. */
export function nextNumber(
  records: readonly StoredRecord[],
  prefix: string,
  issuedAt: string,
  timeZone: string,
): { number: string; sequence: number; year: number } | { error: string } {
  const year = issueYear(issuedAt, timeZone)
  let highest = 0
  for (const record of records) {
    const parsed = parseInvoiceNumber(record.number)
    if (parsed === null) continue
    if (parsed.sequence > highest) highest = parsed.sequence
  }
  try {
    const sequence = nextSequence(highest)
    return { number: formatInvoiceNumber({ prefix, year, sequence }), sequence, year }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'the number could not be assigned' }
  }
}

/** One line the caller asked to bill, before it becomes an invoice line. */
export interface IssueLineInput {
  description: string
  amountMinor: number
  quantity?: number
}

/** Everything the issue form sends. */
export interface IssueRequest {
  lines: readonly IssueLineInput[]
  /** The provider's tax for this invoice, or null when no provider assessed any. */
  providerTax: ProviderTax | null
  /** The buyer's exemption state, which decides whether tax is charged at all. */
  exemption: ExemptionState
  /** The credit the provider applied to this invoice, in minor units. */
  creditAppliedMinor: number
  /** The buyer's reference to print, as typed. */
  buyerReference: string
  /** The invoice language chosen, or null for the workspace default. */
  language: string | null
  /** The number prefix, from configuration. */
  prefix: string
  /** The invoice period this record covers. */
  periodStart: string
  periodEnd: string
  dueOn: string | null
}

/** The document this module would record, ready for the caller to store. */
export interface IssuePlan {
  number: string
  currency: string
  language: 'en' | 'ar'
  buyerReference: string | null
  lines: readonly OneOffLine[]
  netMinor: number
  taxMinor: number
  totalMinor: number
  creditAppliedMinor: number
  netDueMinor: number
  periodStart: string
  periodEnd: string
  dueAt: string | null
  /** The words the document prints, in the invoice's own language. */
  copy: { title: string; footer: string }
  taxBasisNote: string
  exemptionNote: string
}

export type IssueDecision = { ok: true; plan: IssuePlan } | { ok: false; refusals: Message[] }

/**
 * Decides one invoice record. Every refusal names the rule that refused it, and the whole request is
 * refused rather than partially written: a half-issued invoice is a number consumed for nothing.
 */
export function decideIssue(input: RecordsInput, request: IssueRequest): IssueDecision {
  const refusals: Message[] = []

  const seller = sellerBlock({ configured: input.seller })
  if (!seller.ok) refusals.push(seller.reason)

  const reference = normalizeReference({ raw: request.buyerReference })
  if (!reference.ok) refusals.push(reference.reason)
  const referenceValue = reference.ok ? reference.value : ''

  const language = resolveInvoiceLanguage({
    chosen: request.language,
    displayLanguage: input.displayLanguage,
  })
  if (!language.ok) refusals.push(language.reason)

  const lines: OneOffLine[] = []
  for (const line of request.lines) {
    if (line.description.trim() === '') {
      refusals.push(message('billing.records.refusal.line-description'))
      continue
    }
    if (!Number.isInteger(line.amountMinor) || line.amountMinor <= 0) {
      refusals.push(
        message('billing.records.refusal.line-amount', { description: line.description }),
      )
      continue
    }
    lines.push(
      makeOneOffLine({
        description: line.description,
        amountMinor: line.amountMinor,
        ...(line.quantity === undefined ? {} : { quantity: line.quantity }),
      }),
    )
  }
  if (lines.length === 0) refusals.push(message('billing.records.refusal.no-lines'))

  if (refusals.length > 0) return { ok: false, refusals }

  const numbered = nextNumber(input.records, request.prefix, input.now, input.timeZone)
  if ('error' in numbered)
    return {
      ok: false,
      refusals: [message('billing.records.refusal.numbering', { detail: numbered.error })],
    }

  const netMinor = recurringTotalMinor(lines) + oneOffTotalMinor(lines)
  const tax = taxLine({ providerTax: request.providerTax })
  const exemption = exemptionTaxLine({ state: request.exemption })
  const taxMinor = tax.assessed ? tax.amountMinor : 0
  const gross = netMinor + taxMinor
  const credit = creditApplication({
    grossMinor: gross,
    appliedMinor: Math.min(request.creditAppliedMinor, input.creditBalanceMinor, gross),
    balanceBeforeMinor: input.creditBalanceMinor,
  })

  const words = invoiceCopy({
    language: language.ok ? language.language : 'en',
    customerWords: {
      workspaceName: input.workspaceId,
      lineDescriptions: lines.map((line) => line.description),
    },
  })

  return {
    ok: true,
    plan: {
      number: numbered.number,
      currency: input.currency,
      language: language.ok ? language.language : 'en',
      buyerReference: referenceValue === '' ? null : referenceValue,
      lines,
      netMinor,
      taxMinor,
      totalMinor: credit.grossMinor,
      creditAppliedMinor: credit.creditAppliedMinor,
      netDueMinor: credit.netDueMinor,
      periodStart: request.periodStart,
      periodEnd: request.periodEnd,
      dueAt: request.dueOn,
      copy: { title: words.labels.title ?? '', footer: words.footer },
      taxBasisNote: tax.basisNote,
      exemptionNote: exemption.line,
    },
  }
}

/** Whether an issued record may be voided, in the void rule's own words. */
export function voidView(
  input: RecordsInput,
  record: StoredRecord,
  options: { reauthenticated: boolean; reason: string; attemptInFlight: boolean },
): {
  allowed: boolean
  reason: Message | null
  mark: string | null
  lines: readonly string[]
} {
  const decision = decideVoid({
    actorIsOwner: input.role === 'owner',
    reauthenticated: options.reauthenticated,
    invoice: {
      number: record.number,
      payState: recordPayState(record),
      hasAnySettlement: record.paidAt !== null,
    },
    attemptInFlight: options.attemptInFlight,
    openRefundRequestId: null,
    reason: options.reason,
    survivingInvoiceNumber: undefined,
  })
  if (!decision.ok) return { allowed: false, reason: decision.reason, mark: null, lines: [] }
  return {
    allowed: true,
    reason: null,
    mark: decision.documentMark,
    lines: decision.mail.lines,
  }
}

/**
 * The correction (credit note) this record would produce. A correction never edits the original: the
 * caller records a second document that names it, and the pair is what tells the story.
 */
export function correctionView(
  input: RecordsInput,
  record: StoredRecord,
  request: { reason: string; correctedAmountMinor: number; correctedPosition: string },
):
  | { ok: true; number: string; document: ReturnType<typeof issueCorrection> }
  | { ok: false; message: Message } {
  const numbered = nextNumber(input.records, 'CRN', input.now, input.timeZone)
  if ('error' in numbered)
    return {
      ok: false,
      message: message('billing.records.refusal.numbering', { detail: numbered.error }),
    }
  if (!CORRECTION_REASONS.includes(request.reason as CorrectionReason)) {
    return {
      ok: false,
      message: message('billing.records.refusal.correction-reason', {
        reasons: CORRECTION_REASONS.join(', '),
      }),
    }
  }
  const issued = issueCorrection({
    invoice: {
      number: record.number,
      status: 'issued',
      issuedAtMs: Date.parse(record.issuedAt),
      amountMinor: record.totalMinor,
      currency: record.currency,
      taxDetailsRef: input.workspaceId,
    },
    outstandingCorrectionNumber: null,
    correctionNumber: numbered.number,
    nowMs: Date.parse(input.now),
    reason: request.reason,
    correctedAmountMinor: request.correctedAmountMinor,
    correctedPosition: request.correctedPosition,
    taxDetailsRef: input.workspaceId,
  })
  if (!issued.ok) return { ok: false, message: issued.message }
  return { ok: true, number: numbered.number, document: issued }
}

/** The seller block and the buyer block, or the reason an invoice cannot be generated. */
export function identityView(input: RecordsInput): {
  seller: { ok: boolean; line: string | null; missing: readonly string[] }
  buyer: Message
  /** Every billing address the mail path may write to, the billing contact first. */
  billedContacts: readonly string[]
  recipients: { to: string; cc: readonly string[]; unconfirmedSkipped: readonly string[] }
} {
  const seller = sellerBlock({ configured: input.seller })
  const billed = invoiceRecipients(input.contacts)
  const recipients = recipientsForInvoice({
    billingContact: billed[0] ?? input.contacts.primary.email,
    extras: input.extras,
  })
  return {
    seller: seller.ok
      ? { ok: true, line: seller.block.legalName, missing: [] }
      : { ok: false, line: null, missing: seller.missing },
    buyer: whoIsBilledLine(input.contacts),
    billedContacts: billed,
    recipients: {
      to: recipients.to,
      cc: recipients.cc,
      unconfirmedSkipped: recipients.unconfirmedSkipped,
    },
  }
}

/** The tax identity the invoice will print, checked against the country's stated shape. */
export function taxIdentityView(input: RecordsInput): {
  ok: boolean
  line: Message
  visibleToCaller: boolean
} {
  const check = checkTaxId({ country: input.jurisdiction, taxId: null })
  return {
    ok: check.ok,
    line: check.ok ? (check.note ?? message('billing.records.tax-id.as-given')) : check.message,
    visibleToCaller: input.role === 'owner',
  }
}

/** The mail the records screen would send, and the reply address it comes from. */
export function mailView(input: RecordsInput): {
  language: string
  languageNote: Message
  replyTo: string | null
  replyProblem: string | null
  footer: { replyAddress: string; expectationLine: string; responseWindow: string } | null
  queue: string
  answererShows: readonly string[]
  answererNever: readonly string[]
} {
  const invoiceLanguage = resolveInvoiceLanguage({
    chosen: input.invoiceLanguage,
    displayLanguage: input.displayLanguage,
  })
  const resolved = resolveMailLanguage({
    override: input.mailLanguage,
    invoiceLanguage: invoiceLanguage.ok ? invoiceLanguage.language : 'en',
  })
  const language = resolved.ok ? resolved.language : 'en'
  const runbook = replyQueueRunbook()
  const header = replyHeaderFor({ kind: 'invoice', replyTo: runbook.mailbox })
  let footer: { replyAddress: string; expectationLine: string; responseWindow: string } | null =
    null
  if (header.ok) {
    footer = billingFooter({
      replyAddress: header.replyTo,
      responseWindow: 'two business days',
    }).footer
  }
  const answerer = answererView()
  return {
    language,
    languageNote: mailLanguageNote({
      override: resolved.ok
        ? resolved.source === 'workspace-override'
          ? (language as 'en' | 'ar')
          : null
        : null,
      invoiceLanguage: invoiceLanguage.ok ? invoiceLanguage.language : 'en',
    }),
    replyTo: header.ok ? header.replyTo : null,
    replyProblem: header.ok ? null : header.reason,
    footer,
    queue: queueOwnership({ owner: runbook.owner, cadence: runbook.cadence }).line,
    answererShows: answerer.shows,
    answererNever: answerer.never,
  }
}

/** The money timeline as a CSV the owner can hand to bookkeeping (CEX-001 to CEX-003). */
export function ledgerView(
  input: RecordsInput,
  window: { from: string; to: string },
): {
  allowed: boolean
  reason: Message | null
  csv: string | null
  columns: readonly string[]
  note: string | null
} {
  const access = ledgerAccess(input.role === 'owner' ? 'owner' : input.role)
  if (!access.allowed)
    return { allowed: false, reason: access.reason, csv: null, columns: [], note: null }
  const events: MoneyEvent[] = input.records.map((record) => ({
    id: record.id,
    kind: record.kind === 'credit_note' ? 'credit' : 'charge',
    at: withOffset(record.issuedAt),
    amountMinor: record.totalMinor,
    currency: record.currency,
    providerId: 'not-provided',
    appReference: record.number,
    note: record.buyerReference,
    finalized: true,
  }))
  const built = buildLedgerCsv({
    events,
    periodFrom: window.from,
    periodTo: window.to,
    generatedAt: input.now,
    timezone: input.timeZone,
  })
  return {
    allowed: true,
    reason: null,
    csv: built.csv,
    columns: built.columns,
    note: built.excludedNote === '' ? null : built.excludedNote,
  }
}

/**
 * Stored instants are UTC with a `Z`; the ledger states every row with an explicit offset, so a row
 * that says `Z` is written as `+00:00` rather than dropped from the export.
 */
function withOffset(instant: string): string {
  const withoutMillis = instant.replace(/\.\d+/, '')
  return withoutMillis.endsWith('Z') ? `${withoutMillis.slice(0, -1)}+00:00` : withoutMillis
}

/** The year's statement, from the stored rows (YBS-001). */
export function yearView(
  input: RecordsInput,
  year: number,
): {
  allowed: boolean
  reason: Message | null
  summary: ReturnType<typeof summarizeYear> | null
} {
  const access = mayDownloadSummary({
    role: input.role === 'owner' ? 'owner' : input.role,
    plan: input.plan,
  })
  if (!access.allowed) return { allowed: false, reason: access.reason, summary: null }
  const rows: YearInvoiceRow[] = input.records.map((record) => ({
    number: record.number,
    issuedAt: record.issuedAt,
    currency: record.currency,
    netMinor: record.netMinor,
    taxMinor: record.taxMinor,
    grossMinor: record.totalMinor,
    kind: record.kind,
    disputed: record.disputeOpen,
  }))
  return {
    allowed: true,
    reason: null,
    summary: summarizeYear({
      year,
      timeZone: input.timeZone,
      invoices: rows,
      generatedAt: input.now,
    }),
  }
}

/** How long each record is kept, and what no product action may delete (BRR-001, RET-001). */
export function retentionView(input: RecordsInput): {
  jurisdiction: string
  kept: readonly { number: string; keepUntil: string; pass: string }[]
  billingRecordsExcluded: boolean
  voidedKept: boolean
  line: Message
} {
  if (input.jurisdiction.trim() === '') {
    return {
      jurisdiction: '',
      kept: [],
      billingRecordsExcluded: !retentionMaySelect('invoice'),
      voidedKept: true,
      line: message('billing.records.retention.no-jurisdiction'),
    }
  }
  const kept = input.records.map((record) => {
    const keep = keepUntil({ issuedAt: record.issuedAt, jurisdiction: input.jurisdiction })
    const pass = retentionPassDecision({
      kind: record.kind === 'credit_note' ? 'credit_note' : 'invoice',
      keepUntil: keep.keepUntil,
      today: input.today,
    })
    return {
      number: record.number,
      keepUntil: keep.keepUntil,
      pass: pass.delete ? 'past' : 'kept',
    }
  })
  return {
    jurisdiction: input.jurisdiction,
    kept,
    billingRecordsExcluded: !retentionMaySelect('invoice'),
    voidedKept: true,
    line: message('billing.records.retention.legal'),
  }
}

/** The invoice archive request: who may ask, which period, and the manifest it would produce. */
export function archiveView(
  input: RecordsInput,
  preset: ArchivePeriodPreset,
): {
  allowed: boolean
  reason: Message | null
  period: string | null
  manifest: ReturnType<typeof buildManifest> | null
} {
  const decision = decideArchiveRequest({
    role: input.role === 'owner' ? 'owner' : input.role === 'admin' ? 'admin' : 'member',
    preset,
    today: input.today,
  })
  if (!decision.ok) return { allowed: false, reason: decision.reason, period: null, manifest: null }
  const entries: ArchiveInvoice[] = input.records
    .filter((record) => inPeriod(record.issuedAt, decision.period, input.timeZone))
    .map((record) => ({
      number: record.number,
      issuedOn: record.issuedAt.slice(0, 10),
      kind: record.kind === 'credit_note' ? 'credit_note' : 'invoice',
      state: archiveState(record),
    }))
  return {
    allowed: true,
    reason: null,
    period: decision.period.stated,
    manifest: buildManifest({ period: decision.period, invoices: entries }),
  }
}

/** The presets the archive chooser offers, in the order the spec lists them. */
export function archivePresets(): readonly ArchivePeriodPreset[] {
  return ARCHIVE_PERIOD_PRESETS
}

function inPeriod(
  issuedAt: string,
  period: { from: string | null; to: string | null },
  timeZone: string,
): boolean {
  const day = dayIn(issuedAt, timeZone)
  if (period.from !== null && day < period.from) return false
  if (period.to !== null && day > period.to) return false
  return true
}

function dayIn(instant: string, timeZone: string): string {
  return billingDay(instant, timeZone)
}

/**
 * Today's billing day in the workspace's own zone, as a date key. The route and the rules read the
 * day from here so a preview and a write cannot disagree about which day it is.
 */
export function todayIn(now: string, timeZone: string): string {
  return billingDay(now, timeZone)
}

function archiveState(record: StoredRecord): ArchiveInvoice['state'] {
  const state = recordPayState(record)
  if (state === 'void') return 'void'
  // A covered invoice is closed for money: nothing is owed on it, so it is never `open` in a
  // manifest whose whole job is to say which invoices still have something outstanding.
  if (state === 'paid' || state === 'hand-settled' || state === 'credited-zero') return 'paid'
  return 'open'
}

/** Where each record's invoice mail stands, and whether a resend is offered (INR-001 to INR-003). */
export function deliveryView(input: RecordsInput): {
  rows: readonly {
    number: string
    state: string
    problem: Message | null
    /** What the row says about the mail: with no transport, that the owner sends it by hand. */
    line: Message
    resendAllowed: boolean
  }[]
  downloadAlwaysWorks: boolean
  mailTransportConnected: boolean
} {
  const rows = input.records.map((record) => {
    const row = deliveryRow({ invoiceNumber: record.number, sends: input.sends })
    const resend = decideResend({
      invoiceNumber: record.number,
      sends: input.sends,
      to: input.contacts.primary.email,
      billingContact: input.contacts.primary.email,
    })
    const wording = deliveryWording({ row, transportConnected: MAIL_TRANSPORT_CONNECTED })
    return {
      number: record.number,
      state: row.latest === null ? 'not-sent' : row.latest.state,
      // With no mail transport the "not sent" problem is not a fault to fix, it is the build.
      problem: MAIL_TRANSPORT_CONNECTED ? row.problem : null,
      line: wording.line,
      resendAllowed: wording.resendOffered && resend.ok,
    }
  })
  return { rows, downloadAlwaysWorks: true, mailTransportConnected: MAIL_TRANSPORT_CONNECTED }
}

/** The stored payment method, or the plain statement that there is none (PMT-001). */
export function methodView(input: RecordsInput): {
  present: boolean
  line: Message
  note: string
  neverShows: readonly string[]
} {
  const row = methodRow(input.method)
  return { present: row.present, line: row.line, note: row.note, neverShows: METHOD_NEVER_SHOWS }
}

/** Whether the currency may change today, and when the next change is allowed (CUC-001 to CUC-003). */
export function currencyView(
  input: RecordsInput,
  request: { nextCurrency: string; lastChangeOn: string | null },
): { allowed: boolean; reason: Message | null; note: Message; effectiveOn: string | null } {
  const decision = decideCurrencyChange({
    actorIsOwner: input.role === 'owner',
    currentCurrency: input.currency,
    nextCurrency: request.nextCurrency,
    supportedCurrencies: SUPPORTED_CURRENCIES,
    // No price book exists in this tree, so there is no price in the new currency to quote.
    priceInNewCurrencyMinor: null,
    today: input.today,
    lastChangeOn: request.lastChangeOn,
    nextRenewalOn: input.today,
  })
  return {
    allowed: decision.ok,
    reason: decision.ok ? null : decision.reason,
    note: currencyWindowNote({ lastChangeOn: request.lastChangeOn }),
    effectiveOn: decision.ok ? decision.effectiveOn : null,
  }
}

/** Currencies this tree's records are written in; a currency outside it has no price book entry. */
export const SUPPORTED_CURRENCIES = ['USD', 'EUR', 'EGP', 'GBP'] as const

/** The plan-change ask: who may ask, and the words both sides see (PLC-001 to PLC-003). */
export function planAskView(
  input: RecordsInput,
  request: { limitId: string; reason: string; targetPlan: string },
): { allowed: boolean; reason: Message | null; copy: { toMember: Message; toOwner: Message } } {
  const decision = askForPlanChange({
    actorRole: input.role === 'owner' ? 'owner' : input.role === 'admin' ? 'admin' : 'member',
    actorId: input.workspaceId,
    limitId: request.limitId,
    reason: request.reason,
    targetPlan: request.targetPlan,
    priceDifferenceMinor: Number.NaN,
    currency: input.currency,
    hasBillingContact: input.contacts.primary !== null,
    openAskForSameLimit: false,
  })
  return {
    allowed: decision.ok,
    reason: decision.ok ? null : decision.reason,
    copy: askCopy(),
  }
}

/** Numbers the workspace skipped, so a gap in the sequence is a recorded event and not a mystery. */
export function gapView(records: readonly StoredRecord[], gaps: readonly GapRecord[]): string[] {
  const issued = records
    .map((record) => parseInvoiceNumber(record.number)?.sequence)
    .filter((sequence): sequence is number => sequence !== undefined)
  return unexplainedGaps({
    issued,
    gaps: gaps.map((gap) => ({ sequence: parseInvoiceNumber(gap.number)?.sequence ?? 0 })),
  }).map((sequence) => `sequence ${sequence} is missing from the ledger`)
}

/** The buyer reference as the document prints it, in both copies (PON-002). */
export function referenceView(input: RecordsInput): {
  present: boolean
  value: string
  position: string
  languages: readonly string[]
} {
  const printed = referenceOnDocument({ stored: input.buyerReference, copy: 'download' })
  return { ...printed, languages: INVOICE_LANGUAGES }
}

/** Everything the records screen shows, in one read. */
export function recordsScreen(input: RecordsInput, year: number) {
  return {
    workspaceId: input.workspaceId,
    role: input.role,
    currency: input.currency,
    timeZone: input.timeZone,
    plan: input.plan,
    number: nextNumber(input.records, 'INV', input.now, input.timeZone),
    padWidth: DEFAULT_PAD_WIDTH,
    identity: identityView(input),
    taxIdentity: taxIdentityView(input),
    reference: referenceView(input),
    mail: mailView(input),
    delivery: deliveryView(input),
    method: methodView(input),
    currencyChange: currencyView(input, { nextCurrency: input.currency, lastChangeOn: null }),
    retention: retentionView(input),
    year: yearView(input, year),
    archivePresets: archivePresets(),
    planAsk: planAskView(input, {
      limitId: 'workspace_seats',
      reason: 'a limit',
      targetPlan: input.plan,
    }),
  }
}
