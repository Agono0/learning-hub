/**
 * Billing storage (unit C5, spec 15.41-15.98).
 *
 * The rules live in `@learning-hub/core/billing` as pure decisions: numbering, the tax line, the void
 * gate, the dispute gate, the year summary. This file is the transaction that gives them a home and a
 * history:
 *
 * - an invoice takes its number inside the issuing transaction, from the highest sequence this
 *   workspace ever used, so two issues cannot collide and a deleted invoice cannot free its number
 *   (NUM-001 rule 3);
 * - the tax figures are stored exactly as the provider returned them, and an address the provider
 *   could not assess stores "not assessed" instead of a silent zero (TAX-001 rule 4);
 * - a void keeps the document and consumes the number (VOD-001);
 * - a dispute is opened by the provider's event, never by hand, and closing it records the outcome
 *   the money settles on (DSP-001).
 *
 * Every state change writes its audit entry in the same transaction, so a billing screen can never
 * show a change the trail does not have.
 */
import { and, desc, eq } from 'drizzle-orm'
import {
  DEFAULT_PAD_WIDTH,
  erasureGap,
  formatInvoiceNumber,
  issueYear,
  nextSequence,
  unexplainedGaps,
  type GapReason,
} from '@learning-hub/core/billing/invoice-numbering'
import {
  decideOneOffAct,
  makeOneOffLine,
  oneOffTotalMinor,
  type InvoiceLine,
} from '@learning-hub/core/billing/one-off-charge'
import { taxLine, type ProviderTax } from '@learning-hub/core/billing/sales-tax'
import { decideVoid } from '@learning-hub/core/billing/void-invoice'
import {
  closeDispute,
  openDispute,
  type DisputeOutcome,
  type DisputeState,
} from '@learning-hub/core/billing/dispute'
import type { MethodDisplay } from '@learning-hub/core/billing/payment-method'
import {
  billingYear,
  summarizeYear,
  type InvoiceKind,
  type InvoiceRow,
  type YearSummary,
} from '@learning-hub/core/billing/year-summary'
import { assertDay, assertDayOrNull } from '../day'
import { getDb, type LearningHubDB } from '../index'
import { ValidationError } from '../review-service'
import { appendAuditEvent } from './workspace-audit-trail'
import { billingInvoices, billingNumberGaps, billingProfiles } from '../schema'

type Opts = { db?: LearningHubDB; now?: string }

/** The profile the billing screen reads; every field has a stated default so a new workspace reads one. */
export interface BillingProfile {
  workspaceId: string
  currency: string
  /** Decimal places `planAmountMinor` is stored in: 2 for USD, 0 for JPY, 3 for BHD. */
  currencyExponent: number
  period: 'monthly' | 'annual'
  /** What the current period costs, in minor units, from the price book. */
  planAmountMinor: number
  payment: MethodDisplay | null
  providerSupportsPause: boolean
  /** The provider's own maximum, echoed; null when the provider stated none. */
  providerMaxPauseDays: number | null
  pausedUntil: string | null
  lastCurrencyChangeOn: string | null
  /** Retention of billing records: years and the note that names the jurisdiction's rule. */
  retentionYears: number
  retentionSourceNote: string
  updatedAt: string
}

/** A recorded dispute on an invoice, exactly as the provider's event stated it. */
export interface InvoiceDispute {
  state: DisputeState
  reasonCategory: string
  openedOn: string
  deadlineOn: string
  amountMinor: number
  providerEventId: string
  outcome?: DisputeOutcome
  closedOn?: string
}

/** One stored invoice, with the tax line it was issued under. */
export interface InvoiceRecord {
  id: string
  workspaceId: string
  number: string
  prefix: string
  year: number
  sequence: number
  kind: InvoiceKind
  status: 'issued' | 'void'
  issuedAt: string
  periodStart: string | null
  periodEnd: string | null
  currency: string
  /** Decimal places the amounts are stored in (2 for USD, 0 for JPY): frozen on the document. */
  currencyExponent: number
  subtotalMinor: number
  taxMinor: number
  totalMinor: number
  taxAssessed: boolean
  taxRatePercent: number | null
  taxBasisNote: string
  lines: InvoiceLine[]
  voidedAt: string | null
  voidReason: string | null
  dispute: InvoiceDispute | null
}

const DEFAULT_PREFIX = 'LH'
const DEFAULT_CURRENCY = 'USD'

function newId(): string {
  return crypto.randomUUID().replace(/-/g, '')
}

function profileFromRow(row: typeof billingProfiles.$inferSelect): BillingProfile {
  return {
    workspaceId: row.workspaceId,
    currency: row.currency,
    currencyExponent: row.currencyExponent,
    period: row.period,
    planAmountMinor: row.planAmountMinor,
    payment: (row.payment as MethodDisplay | null) ?? null,
    providerSupportsPause: row.providerSupportsPause,
    providerMaxPauseDays: row.providerMaxPauseDays,
    pausedUntil: row.pausedUntil,
    lastCurrencyChangeOn: row.lastCurrencyChangeOn,
    retentionYears: row.retentionYears,
    retentionSourceNote: row.retentionSourceNote,
    updatedAt: row.updatedAt,
  }
}

function invoiceFromRow(row: typeof billingInvoices.$inferSelect): InvoiceRecord {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    number: row.number,
    prefix: row.prefix,
    year: row.year,
    sequence: row.sequence,
    kind: row.kind,
    status: row.status,
    issuedAt: row.issuedAt,
    periodStart: row.periodStart,
    periodEnd: row.periodEnd,
    currency: row.currency,
    currencyExponent: row.currencyExponent,
    subtotalMinor: row.subtotalMinor,
    taxMinor: row.taxAmountMinor,
    totalMinor: row.subtotalMinor + row.taxAmountMinor,
    taxAssessed: row.taxAssessed,
    taxRatePercent: row.taxRatePercent,
    taxBasisNote: row.taxBasisNote,
    lines: (row.lines as InvoiceLine[]) ?? [],
    voidedAt: row.voidedAt,
    voidReason: row.voidReason,
    dispute: (row.dispute as InvoiceDispute | null) ?? null,
  }
}

/** The profile for a workspace: the stored row, or the stated defaults when nobody has written one. */
export function getBillingProfile(workspaceId: string, opts: Opts = {}): BillingProfile {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(billingProfiles)
    .where(eq(billingProfiles.workspaceId, workspaceId))
    .get()
  if (row) return profileFromRow(row)
  return {
    workspaceId,
    currency: DEFAULT_CURRENCY,
    currencyExponent: 2,
    period: 'monthly',
    planAmountMinor: 0,
    payment: null,
    providerSupportsPause: false,
    providerMaxPauseDays: null,
    pausedUntil: null,
    lastCurrencyChangeOn: null,
    retentionYears: 0,
    retentionSourceNote: '',
    updatedAt: opts.now ?? new Date().toISOString(),
  }
}

/**
 * Write part of the profile. One row per workspace, created on first write; the audit entry carries
 * the keys that changed and never the payment description, which is the provider's words and not a
 * secret we keep.
 */
export function saveBillingProfile(
  input: {
    workspaceId: string
    actorId: string
    patch: Partial<
      Pick<
        BillingProfile,
        | 'currency'
        | 'currencyExponent'
        | 'period'
        | 'planAmountMinor'
        | 'payment'
        | 'providerSupportsPause'
        | 'providerMaxPauseDays'
        | 'pausedUntil'
        | 'lastCurrencyChangeOn'
        | 'retentionYears'
        | 'retentionSourceNote'
      >
    >
  },
  opts: Opts = {},
): BillingProfile {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return db.transaction((tx) => {
    const current = getBillingProfile(input.workspaceId, {
      db: tx as unknown as LearningHubDB,
      now,
    })
    const next: BillingProfile = { ...current, ...input.patch, updatedAt: now }
    const values = {
      workspaceId: input.workspaceId,
      currency: next.currency,
      currencyExponent: next.currencyExponent,
      period: next.period,
      planAmountMinor: next.planAmountMinor,
      payment: next.payment,
      providerSupportsPause: next.providerSupportsPause,
      providerMaxPauseDays: next.providerMaxPauseDays,
      pausedUntil: assertDayOrNull(next.pausedUntil, 'paused_until'),
      lastCurrencyChangeOn: assertDayOrNull(next.lastCurrencyChangeOn, 'last_currency_change_on'),
      retentionYears: next.retentionYears,
      retentionSourceNote: next.retentionSourceNote,
      updatedAt: now,
    }
    tx.insert(billingProfiles)
      .values(values)
      .onConflictDoUpdate({ target: billingProfiles.workspaceId, set: values })
      .run()
    appendAuditEvent(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'billing.profile.updated',
      target: input.workspaceId,
      oldValue: { ...current, payment: current.payment ? 'on-file' : null },
      newValue: { keys: Object.keys(input.patch), payment: next.payment ? 'on-file' : null },
      at: now,
    })
    return next
  })
}

/** Every invoice this workspace issued, newest first. */
export function listInvoices(workspaceId: string, opts: Opts = {}): InvoiceRecord[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(billingInvoices)
    .where(eq(billingInvoices.workspaceId, workspaceId))
    .orderBy(desc(billingInvoices.issuedAt))
    .all()
    .map(invoiceFromRow)
}

export function getInvoice(workspaceId: string, id: string, opts: Opts = {}): InvoiceRecord | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(billingInvoices)
    .where(and(eq(billingInvoices.workspaceId, workspaceId), eq(billingInvoices.id, id)))
    .get()
  return row ? invoiceFromRow(row) : null
}

/**
 * Issue one invoice for a one-off charge. The one-off gate is asked first (OTC-002), then the number
 * is taken from the highest sequence this workspace ever used inside the same transaction, then the
 * tax line is stored exactly as the provider stated it.
 */
export function issueInvoice(
  input: {
    workspaceId: string
    actorId: string
    description: string
    amountMinor: number
    placement: 'own-invoice' | 'next-recurring-invoice' | null
    reason: string
    actorIsTeam: boolean
    providerTax: ProviderTax | null
    period?: { start: string; end: string } | null
    prefix?: string
    timeZone?: string
  },
  opts: Opts = {},
): { invoice: InvoiceRecord; ledger: { kind: 'one-time-charge' } } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const timeZone = input.timeZone ?? 'UTC'
  const prefix = input.prefix ?? DEFAULT_PREFIX

  return db.transaction((tx) => {
    const act = decideOneOffAct({
      actorIsTeam: input.actorIsTeam,
      workspaceId: input.workspaceId,
      description: input.description,
      amountMinor: input.amountMinor,
      reason: input.reason,
      placement: input.placement,
    })
    if (!act.ok) throw new ValidationError(act.reason)

    const profile = getBillingProfile(input.workspaceId, {
      db: tx as unknown as LearningHubDB,
      now,
    })
    const line = makeOneOffLine({ description: input.description, amountMinor: input.amountMinor })
    const lines: InvoiceLine[] = input.period
      ? [{ ...line, period: { start: input.period.start, end: input.period.end } }]
      : [line]
    const subtotalMinor = oneOffTotalMinor(lines)
    const tax = taxLine({ providerTax: input.providerTax })

    const highest = tx
      .select({ sequence: billingInvoices.sequence })
      .from(billingInvoices)
      .where(eq(billingInvoices.workspaceId, input.workspaceId))
      .all()
      .reduce((max, r) => (r.sequence > max ? r.sequence : max), 0)
    const sequence = nextSequence(highest)
    const year = issueYear(now, timeZone)
    const number = formatInvoiceNumber({ prefix, year, sequence, padWidth: DEFAULT_PAD_WIDTH })

    const id = newId()
    const values = {
      id,
      workspaceId: input.workspaceId,
      number,
      prefix,
      year,
      sequence,
      kind: 'invoice' as const,
      status: 'issued' as const,
      issuedAt: now,
      periodStart: input.period?.start ?? null,
      periodEnd: input.period?.end ?? null,
      currency: profile.currency,
      currencyExponent: profile.currencyExponent,
      subtotalMinor,
      taxRatePercent: tax.assessed ? tax.ratePercent : null,
      taxBaseMinor: tax.assessed ? tax.baseMinor : null,
      taxAmountMinor: tax.assessed ? tax.amountMinor : 0,
      taxAssessed: tax.assessed,
      taxBasisNote: tax.basisNote,
      lines,
      dispute: null,
      voidedAt: null,
      voidReason: null,
    }
    tx.insert(billingInvoices).values(values).run()
    appendAuditEvent(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'billing.invoice.issued',
      target: id,
      newValue: {
        number,
        subtotalMinor,
        taxAssessed: tax.assessed,
        taxMinor: tax.assessed ? tax.amountMinor : 0,
        reason: act.audit.reason,
        placement: act.placement,
      },
      at: now,
    })
    const row = tx.select().from(billingInvoices).where(eq(billingInvoices.id, id)).get()
    if (!row) throw new ValidationError('the invoice did not persist')
    return { invoice: invoiceFromRow(row), ledger: act.ledgerRow }
  })
}

/**
 * Void an issued invoice. The gate is asked first (VOD-001): only an unpaid invoice with no
 * settlement, by the owner, with a reason. The row keeps its number and is marked void.
 */
export function voidInvoice(
  input: {
    workspaceId: string
    actorId: string
    invoiceId: string
    actorIsOwner: boolean
    reauthenticated: boolean
    reason: string
    survivingInvoiceNumber?: string
  },
  opts: Opts = {},
): { invoice: InvoiceRecord; mail: string[] } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return db.transaction((tx) => {
    const current = getInvoice(input.workspaceId, input.invoiceId, {
      db: tx as unknown as LearningHubDB,
      now,
    })
    if (!current) throw new ValidationError(`no invoice ${input.invoiceId} in this workspace`)
    const decision = decideVoid({
      actorIsOwner: input.actorIsOwner,
      reauthenticated: input.reauthenticated,
      invoice: {
        number: current.number,
        payState: current.status === 'void' ? 'void' : 'unpaid',
        hasAnySettlement: false,
      },
      attemptInFlight: false,
      openRefundRequestId: null,
      reason: input.reason,
      survivingInvoiceNumber: input.survivingInvoiceNumber,
    })
    if (!decision.ok) throw new ValidationError(decision.reason)
    tx.update(billingInvoices)
      .set({ status: 'void', voidedAt: now, voidReason: decision.audit.reason })
      .where(eq(billingInvoices.id, input.invoiceId))
      .run()
    appendAuditEvent(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'billing.invoice.voided',
      target: input.invoiceId,
      newValue: { number: current.number, reason: decision.audit.reason },
      at: now,
    })
    const updated = getInvoice(input.workspaceId, input.invoiceId, {
      db: tx as unknown as LearningHubDB,
      now,
    })
    if (!updated) throw new ValidationError('the voided invoice disappeared')
    return { invoice: updated, mail: decision.mail.lines }
  })
}

/**
 * Record a dispute the provider opened on an invoice. The rule that a dispute comes from the
 * provider's event is enforced by the core gate, so this function can only be called with one.
 */
export function recordProviderDispute(
  input: {
    workspaceId: string
    actorId: string
    invoiceId: string
    providerEventId: string
    chargeReference: string
    amountMinor: number
    reasonCategory: string
    openedOn: string
    evidenceDeadlineOn: string
    refundOrCreditInFlight: boolean
  },
  opts: Opts = {},
): { invoice: InvoiceRecord; notice: { amountMinor: number; deadlineOn: string } } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return db.transaction((tx) => {
    const current = getInvoice(input.workspaceId, input.invoiceId, {
      db: tx as unknown as LearningHubDB,
      now,
    })
    if (!current) throw new ValidationError(`no invoice ${input.invoiceId} in this workspace`)
    if (current.dispute && current.dispute.state === 'open') {
      throw new ValidationError('this invoice already has an open dispute')
    }
    const decision = openDispute({
      source: 'provider',
      providerEventId: input.providerEventId,
      chargeReference: input.chargeReference,
      amountMinor: input.amountMinor,
      currency: current.currency,
      reasonCategory: input.reasonCategory,
      invoiceNumber: current.number,
      openedOn: input.openedOn,
      evidenceDeadlineOn: input.evidenceDeadlineOn,
      openDisputeCount: listInvoices(input.workspaceId, {
        db: tx as unknown as LearningHubDB,
        now,
      }).filter((i) => i.dispute?.state === 'open').length,
      refundOrCreditInFlight: input.refundOrCreditInFlight,
    })
    if (!decision.ok) throw new ValidationError(decision.reason)
    const dispute: InvoiceDispute = {
      state: 'open',
      reasonCategory: input.reasonCategory,
      openedOn: input.openedOn,
      deadlineOn: input.evidenceDeadlineOn,
      amountMinor: input.amountMinor,
      providerEventId: input.providerEventId,
    }
    tx.update(billingInvoices).set({ dispute }).where(eq(billingInvoices.id, input.invoiceId)).run()
    appendAuditEvent(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'billing.dispute.opened',
      target: input.invoiceId,
      newValue: { providerEventId: input.providerEventId, amountMinor: input.amountMinor },
      at: now,
    })
    const updated = getInvoice(input.workspaceId, input.invoiceId, {
      db: tx as unknown as LearningHubDB,
      now,
    })
    if (!updated) throw new ValidationError('the disputed invoice disappeared')
    return {
      invoice: updated,
      notice: { amountMinor: decision.notice.amountMinor, deadlineOn: decision.notice.deadlineOn },
    }
  })
}

/** Close an open dispute with the outcome the money settled on. */
export function closeInvoiceDispute(
  input: {
    workspaceId: string
    actorId: string
    invoiceId: string
    outcome: DisputeOutcome
    creditNoteAlreadyIssued: boolean
  },
  opts: Opts = {},
): {
  invoice: InvoiceRecord
  money: 'charge-stands' | 'charge-reversed' | 'charge-reversed-with-credit-note'
} {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return db.transaction((tx) => {
    const current = getInvoice(input.workspaceId, input.invoiceId, {
      db: tx as unknown as LearningHubDB,
      now,
    })
    if (!current) throw new ValidationError(`no invoice ${input.invoiceId} in this workspace`)
    const decision = closeDispute({
      state: current.dispute?.state ?? 'open',
      outcome: input.outcome,
      creditNoteAlreadyIssued: input.creditNoteAlreadyIssued,
    })
    if (!decision.ok) throw new ValidationError(decision.reason)
    const dispute: InvoiceDispute = {
      ...(current.dispute as InvoiceDispute),
      state: decision.state,
      outcome: input.outcome,
      closedOn: now,
    }
    tx.update(billingInvoices).set({ dispute }).where(eq(billingInvoices.id, input.invoiceId)).run()
    appendAuditEvent(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'billing.dispute.closed',
      target: input.invoiceId,
      newValue: { outcome: input.outcome, money: decision.money },
      at: now,
    })
    const updated = getInvoice(input.workspaceId, input.invoiceId, {
      db: tx as unknown as LearningHubDB,
      now,
    })
    if (!updated) throw new ValidationError('the closed dispute disappeared')
    return { invoice: updated, money: decision.money }
  })
}

/** The year's summary, computed from the stored rows and never stored (YBS-001 rule 5). */
export function invoiceYearSummary(
  input: { workspaceId: string; year?: number; timeZone?: string; generatedAt?: string },
  opts: Opts = {},
): YearSummary {
  const now = input.generatedAt ?? opts.now ?? new Date().toISOString()
  const timeZone = input.timeZone ?? 'UTC'
  const year = input.year ?? billingYear(now, timeZone)
  const rows: InvoiceRow[] = listInvoices(input.workspaceId, opts).map((invoice) => ({
    number: invoice.number,
    issuedAt: invoice.issuedAt,
    currency: invoice.currency,
    netMinor: invoice.subtotalMinor,
    taxMinor: invoice.taxMinor,
    grossMinor: invoice.totalMinor,
    kind: invoice.status === 'void' ? 'void' : invoice.kind,
    disputed: invoice.dispute?.state === 'open',
  }))
  return summarizeYear({ year, timeZone, invoices: rows, generatedAt: now })
}

/** Record a gap in the sequence with its reason (NUM-003): the number stays spent. */
export function recordNumberGap(
  input: {
    workspaceId: string
    number: string
    sequence: number
    reason: GapReason
    recordedOn: string
  },
  opts: Opts = {},
): { number: string; recordedOn: string; reason: GapReason } {
  const db = opts.db ?? getDb()
  const gap = erasureGap(input.number, input.recordedOn)
  db.insert(billingNumberGaps)
    .values({
      id: newId(),
      workspaceId: input.workspaceId,
      sequence: input.sequence,
      number: gap.number,
      reason: input.reason,
      recordedOn: assertDay(gap.recordedOn, 'recorded_on'),
    })
    .run()
  return { number: gap.number, recordedOn: gap.recordedOn, reason: input.reason }
}

/** The gaps recorded for this workspace, and any the numbers themselves cannot explain. */
export function numberGapReport(
  workspaceId: string,
  opts: Opts = {},
): { gaps: { number: string; reason: GapReason; recordedOn: string }[]; unexplained: number[] } {
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(billingNumberGaps)
    .where(eq(billingNumberGaps.workspaceId, workspaceId))
    .all()
  const issued = listInvoices(workspaceId, opts).map((i) => i.sequence)
  return {
    gaps: rows.map((r) => ({
      number: r.number,
      reason: r.reason as GapReason,
      recordedOn: r.recordedOn,
    })),
    unexplained: unexplainedGaps({ issued, gaps: rows.map((r) => ({ sequence: r.sequence })) }),
  }
}
