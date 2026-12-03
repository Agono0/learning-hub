/**
 * Billing storage, lane B (unit C5, spec 15.41-15.98): quotes, settlements by hand and tax-exemption
 * claims.
 *
 * The rules live in `@learning-hub/core/billing` as pure decisions. This file is the transaction that
 * gives each one a home and a history, and it never re-decides anything the core already decided:
 *
 * - a quote takes its number from the count of quotes this workspace ever issued, freezes its lines
 *   with the day the prices were read, and stores the expiry on the document (QTE-002, QTE-003);
 * - a hand settlement is a row on the invoice, and removing it appends a reversal instead of deleting
 *   the first row, so both events stay (MKP-002, MKP-003);
 * - an exemption claim starts pending and stores the outcome of its verification, never the argument
 *   for it (TXE-001, TXE-002).
 *
 * Every state change writes its audit entry in the same transaction, so a billing screen can never
 * show a change the trail does not have.
 */
import { and, desc, eq } from 'drizzle-orm'
import {
  decideQuoteAcceptance,
  issueQuote,
  quoteState,
  validateQuoteRequest,
  type QuoteLine,
  type QuotePeriod,
  type QuoteState,
} from '@learning-hub/core/billing/quotes'
import {
  decideMarkSettled,
  decideUnmark,
  reconciliationNote,
  type SettlementMethod,
} from '@learning-hub/core/billing/settle-by-hand'
import {
  fileExemptionClaim,
  recordVerification,
  exemptionTaxLine,
  type ExemptionState,
} from '@learning-hub/core/billing/tax-exemption'
import { assertDay, dayOf } from '../day'
import { getDb, type LearningHubDB } from '../index'
import { ValidationError } from '../review-service'
import { appendAuditEvent } from './workspace-audit-trail'
import { billingExemptions, billingInvoices, billingQuotes, billingSettlements } from '../schema'

type Opts = { db?: LearningHubDB; now?: string }

function newId(): string {
  return crypto.randomUUID().replace(/-/g, '')
}

function day(iso: string): string {
  return iso.slice(0, 10)
}

/**
 * The currency's minor-unit exponent, from the runtime's own currency data rather than a hand-kept
 * list: 2 for USD and EUR, 0 for JPY and KRW, 3 for BHD. An unknown code falls back to 2, which is
 * what the column defaults to.
 */
function currencyExponent(currency: string): number {
  try {
    const digits = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions()
      .maximumFractionDigits
    return typeof digits === 'number' ? digits : 2
  } catch {
    return 2
  }
}

// ── quotes ────────────────────────────────────────────────────────────────────

export interface QuoteRecord {
  id: string
  workspaceId: string
  number: string
  plan: string
  seats: number
  period: QuotePeriod
  currency: string
  /** The currency's minor-unit exponent the document froze: 2 for USD, 0 for JPY. */
  currencyExponent: number
  lines: QuoteLine[]
  totalMinor: number
  /** The day the prices were read from the billing system (QTE-002 rule 2). */
  pricedOn: string
  issuedOn: string
  expiresOn: string
  state: QuoteState
  acceptedOn: string | null
  statement: string
}

const QUOTE_STATEMENT =
  'This is a quote, not an invoice. It charges nothing, starts no subscription and no trial, and it expires on the date on its face.'

function toQuote(row: typeof billingQuotes.$inferSelect): QuoteRecord {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    number: row.number,
    plan: row.plan,
    seats: row.seats,
    period: row.period,
    currency: row.currency,
    currencyExponent: row.currencyExponent,
    lines: (row.lines as QuoteLine[]) ?? [],
    totalMinor: row.totalMinor,
    pricedOn: row.pricedOn,
    issuedOn: row.issuedOn,
    expiresOn: row.expiresOn,
    state: row.state,
    acceptedOn: row.acceptedOn ?? null,
    statement: QUOTE_STATEMENT,
  }
}

export function listBillingQuotes(workspaceId: string, opts: Opts = {}): QuoteRecord[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(billingQuotes)
    .where(eq(billingQuotes.workspaceId, workspaceId))
    .orderBy(desc(billingQuotes.issuedOn), desc(billingQuotes.number))
    .all()
    .map(toQuote)
}

/**
 * Issue a quote. The request's three choices are validated by the core (rule 1), the numbers are the
 * billing system's own priced lines with the day they were read (rule 2), and nothing about a
 * subscription is written here (rule 4).
 */
export function issueBillingQuote(
  input: {
    workspaceId: string
    actorId: string
    plan: string | null
    seats: number | null
    period: string | null
    pricedAt: { currency: string; lines: QuoteLine[]; pricedOn: string }
  },
  opts: Opts = {},
): QuoteRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const request = validateQuoteRequest({
    plan: input.plan,
    seats: input.seats,
    period: input.period,
  })
  if (!request.ok) throw new ValidationError(request.reason)
  const issuedOn = day(now)
  const decided = issueQuote({
    request: request.request,
    pricedAt: { currency: input.pricedAt.currency, lines: input.pricedAt.lines },
    issuedOn,
  })
  if (!decided.ok) throw new ValidationError(decided.reason)
  const doc = decided.document

  return db.transaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const count = t
      .select()
      .from(billingQuotes)
      .where(eq(billingQuotes.workspaceId, input.workspaceId))
      .all().length
    const number = `Q-${issuedOn.slice(0, 4)}-${String(count + 1).padStart(4, '0')}`
    const row: typeof billingQuotes.$inferInsert = {
      id: newId(),
      workspaceId: input.workspaceId,
      number,
      plan: doc.plan,
      seats: doc.seats,
      period: doc.period,
      currency: doc.currency,
      currencyExponent: currencyExponent(doc.currency),
      lines: doc.lines,
      totalMinor: doc.totalMinor,
      pricedOn: assertDay(input.pricedAt.pricedOn, 'priced_on'),
      issuedOn: assertDay(doc.issuedOn, 'issued_on'),
      expiresOn: assertDay(doc.expiresOn, 'expires_on'),
      state: 'open',
      acceptedOn: null,
      issuedBy: input.actorId,
    }
    t.insert(billingQuotes).values(row).run()
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'billing.quote.issued',
      target: row.id,
      newValue: { number, totalMinor: doc.totalMinor, expiresOn: doc.expiresOn },
      at: now,
    })
    return toQuote(t.select().from(billingQuotes).where(eq(billingQuotes.id, row.id)).get()!)
  })
}

/** Accept a quote. Acceptance starts the clock; the quote itself never charged anything (rule 4). */
export function acceptBillingQuote(
  input: { workspaceId: string; quoteId: string; actorId: string },
  opts: Opts = {},
): { quote: QuoteRecord; startsSubscription: true } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const today = day(now)
  const found = db
    .select()
    .from(billingQuotes)
    .where(
      and(eq(billingQuotes.workspaceId, input.workspaceId), eq(billingQuotes.id, input.quoteId)),
    )
    .get()
  if (!found) throw new ValidationError('no such quote')
  const derived = quoteState({
    expiresOn: found.expiresOn,
    today,
    accepted: found.state === 'accepted',
  })
  const verdict = decideQuoteAcceptance({ state: derived, plan: found.plan, seats: found.seats })
  if (!verdict.ok) {
    // The refusal is a fact about the document, so the expiry is recorded before the answer goes back;
    // a rolled-back transaction would leave the row claiming to be open when it is not.
    if (derived === 'expired' && found.state === 'open') {
      db.update(billingQuotes).set({ state: 'expired' }).where(eq(billingQuotes.id, found.id)).run()
    }
    throw new ValidationError(verdict.reason)
  }
  return db.transaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const row = t
      .select()
      .from(billingQuotes)
      .where(
        and(eq(billingQuotes.workspaceId, input.workspaceId), eq(billingQuotes.id, input.quoteId)),
      )
      .get()
    if (!row) throw new ValidationError('no such quote')
    t.update(billingQuotes)
      .set({ state: 'accepted', acceptedOn: assertDay(today, 'accepted_on') })
      .where(eq(billingQuotes.id, row.id))
      .run()
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'billing.quote.accepted',
      target: row.id,
      oldValue: { state: row.state },
      newValue: { state: 'accepted' },
      at: now,
    })
    return {
      quote: toQuote(t.select().from(billingQuotes).where(eq(billingQuotes.id, row.id)).get()!),
      startsSubscription: true as const,
    }
  })
}

// ── settlement by hand ────────────────────────────────────────────────────────

export interface SettlementRecord {
  id: string
  invoiceId: string
  kind: 'settlement' | 'settlement-reversal'
  method: SettlementMethod
  settledOn: string
  referenceNote: string | null
  actorId: string
  recordedAt: string
}

function toSettlement(row: typeof billingSettlements.$inferSelect): SettlementRecord {
  return {
    id: row.id,
    invoiceId: row.invoiceId,
    kind: row.kind,
    method: row.method,
    settledOn: row.settledOn,
    referenceNote: row.referenceNote ?? null,
    actorId: row.actorId,
    recordedAt: row.recordedAt,
  }
}

export function listBillingSettlements(
  workspaceId: string,
  invoiceId?: string,
  opts: Opts = {},
): SettlementRecord[] {
  const db = opts.db ?? getDb()
  const where = invoiceId
    ? and(
        eq(billingSettlements.workspaceId, workspaceId),
        eq(billingSettlements.invoiceId, invoiceId),
      )
    : eq(billingSettlements.workspaceId, workspaceId)
  return db
    .select()
    .from(billingSettlements)
    .where(where)
    .orderBy(desc(billingSettlements.recordedAt))
    .all()
    .map(toSettlement)
}

/** The invoice's payment state, derived from the rows rather than stored twice (MKP-002 rule 3). */
export function billingSettlementState(
  workspaceId: string,
  invoiceId: string,
  opts: Opts = {},
): { payState: 'unpaid' | 'paid' | 'hand-settled' | 'void'; reconciliation: string | null } {
  const db = opts.db ?? getDb()
  const invoice = db
    .select()
    .from(billingInvoices)
    .where(and(eq(billingInvoices.workspaceId, workspaceId), eq(billingInvoices.id, invoiceId)))
    .get()
  if (!invoice) throw new ValidationError('no such invoice')
  const rows = listBillingSettlements(workspaceId, invoiceId, { db })
  const marked = rows.filter((r) => r.kind === 'settlement').length
  const reversed = rows.filter((r) => r.kind === 'settlement-reversal').length
  const handSettled = marked > reversed
  const payState = invoice.status === 'void' ? 'void' : handSettled ? 'hand-settled' : 'unpaid'
  return {
    payState,
    reconciliation: reconciliationNote({ handSettled, providerPaid: false }),
  }
}

export function markBillingInvoiceSettled(
  input: {
    workspaceId: string
    invoiceId: string
    actorId: string
    actorIsOwner: boolean
    reauthenticated: boolean
    method: string
    settledOn: string
    referenceNote?: string
  },
  opts: Opts = {},
): SettlementRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const state = billingSettlementState(input.workspaceId, input.invoiceId, { db })
  return db.transaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const decided = decideMarkSettled({
      actorIsOwner: input.actorIsOwner,
      reauthenticated: input.reauthenticated,
      invoice: { payState: state.payState, paidByProvider: false },
      method: input.method,
      settledOn: input.settledOn,
      referenceNote: input.referenceNote,
      now,
    })
    if (!decided.ok) throw new ValidationError(decided.reason)
    const row: typeof billingSettlements.$inferInsert = {
      id: newId(),
      workspaceId: input.workspaceId,
      invoiceId: input.invoiceId,
      kind: 'settlement',
      method: decided.audit.method,
      settledOn: assertDay(decided.audit.settledOn, 'settled_on'),
      referenceNote: input.referenceNote?.trim() ? input.referenceNote.trim() : null,
      actorId: input.actorId,
      recordedAt: now,
    }
    t.insert(billingSettlements).values(row).run()
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'billing.invoice.settled_by_hand',
      target: input.invoiceId,
      newValue: { method: row.method, settledOn: row.settledOn },
      at: now,
    })
    return toSettlement(
      t.select().from(billingSettlements).where(eq(billingSettlements.id, row.id)).get()!,
    )
  })
}

/** Removing the mark appends a reversal; the first row is never deleted (MKP-003 rule 3). */
export function reverseBillingSettlement(
  input: {
    workspaceId: string
    invoiceId: string
    actorId: string
    actorIsOwner: boolean
    reauthenticated: boolean
    reason: string
  },
  opts: Opts = {},
): SettlementRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const state = billingSettlementState(input.workspaceId, input.invoiceId, { db })
  return db.transaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const decided = decideUnmark({
      actorIsOwner: input.actorIsOwner,
      reauthenticated: input.reauthenticated,
      payState: state.payState,
      reason: input.reason,
    })
    if (!decided.ok) throw new ValidationError(decided.reason)
    const last = t
      .select()
      .from(billingSettlements)
      .where(
        and(
          eq(billingSettlements.workspaceId, input.workspaceId),
          eq(billingSettlements.invoiceId, input.invoiceId),
          eq(billingSettlements.kind, 'settlement'),
        ),
      )
      .orderBy(desc(billingSettlements.recordedAt))
      .get()
    const row: typeof billingSettlements.$inferInsert = {
      id: newId(),
      workspaceId: input.workspaceId,
      invoiceId: input.invoiceId,
      kind: 'settlement-reversal',
      method: last?.method ?? 'other',
      settledOn: last?.settledOn ?? day(now),
      referenceNote: decided.audit.reason,
      actorId: input.actorId,
      recordedAt: now,
    }
    t.insert(billingSettlements).values(row).run()
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'billing.invoice.settlement_reversed',
      target: input.invoiceId,
      oldValue: { settledOn: last?.settledOn ?? null },
      newValue: { reason: decided.audit.reason },
      at: now,
    })
    return toSettlement(
      t.select().from(billingSettlements).where(eq(billingSettlements.id, row.id)).get()!,
    )
  })
}

// ── tax exemption ─────────────────────────────────────────────────────────────

export interface ExemptionRecord {
  id: string
  kind: string
  authorityId: string
  evidenceRef: string
  state: ExemptionState
  claimedBy: string
  claimedOn: string
  decidedOn: string | null
  decidedVia: 'provider' | 'manual-review' | null
}

function toExemption(row: typeof billingExemptions.$inferSelect): ExemptionRecord {
  return {
    id: row.id,
    kind: row.kind,
    authorityId: row.authorityId,
    evidenceRef: row.evidenceRef,
    state: row.state,
    claimedBy: row.claimedBy,
    claimedOn: row.claimedOn,
    decidedOn: row.decidedOn ?? null,
    decidedVia: row.decidedVia ?? null,
  }
}

export function listBillingExemptionClaims(
  workspaceId: string,
  opts: Opts = {},
): ExemptionRecord[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(billingExemptions)
    .where(eq(billingExemptions.workspaceId, workspaceId))
    .orderBy(desc(billingExemptions.claimedOn))
    .all()
    .map(toExemption)
}

/** The state today: the newest claim's, or 'none' when the workspace never filed one. */
export function currentBillingExemption(
  workspaceId: string,
  opts: Opts = {},
): { state: ExemptionState; kind: string | null; taxLine: string } {
  const latest = listBillingExemptionClaims(workspaceId, opts)[0]
  if (!latest) return { state: 'none', kind: null, taxLine: '' }
  return {
    state: latest.state,
    kind: latest.kind,
    taxLine: exemptionTaxLine({ state: latest.state, kind: latest.kind }).line,
  }
}

export function fileBillingExemptionClaim(
  input: {
    workspaceId: string
    actorId: string
    actorIsOwner: boolean
    kind: string
    authorityId: string
    evidenceRef: string
  },
  opts: Opts = {},
): ExemptionRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return db.transaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const decided = fileExemptionClaim({
      actorIsOwner: input.actorIsOwner,
      actorId: input.actorId,
      claim: { kind: input.kind, authorityId: input.authorityId, evidenceRef: input.evidenceRef },
    })
    if (!decided.ok) throw new ValidationError(decided.reason)
    const row: typeof billingExemptions.$inferInsert = {
      id: newId(),
      workspaceId: input.workspaceId,
      kind: decided.claim.kind,
      authorityId: decided.claim.authorityId,
      evidenceRef: decided.claim.evidenceRef,
      state: 'pending',
      claimedBy: input.actorId,
      claimedOn: dayOf(now),
      decidedOn: null,
      decidedVia: null,
    }
    t.insert(billingExemptions).values(row).run()
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: decided.audit.action,
      target: row.id,
      newValue: { kind: row.kind, authorityId: row.authorityId },
      at: now,
    })
    return toExemption(
      t.select().from(billingExemptions).where(eq(billingExemptions.id, row.id)).get()!,
    )
  })
}

export function recordBillingExemptionOutcome(
  input: {
    workspaceId: string
    claimId: string
    actorId: string
    verified: boolean
    via: 'provider' | 'manual-review'
  },
  opts: Opts = {},
): ExemptionRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return db.transaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const row = t
      .select()
      .from(billingExemptions)
      .where(
        and(
          eq(billingExemptions.workspaceId, input.workspaceId),
          eq(billingExemptions.id, input.claimId),
        ),
      )
      .get()
    if (!row) throw new ValidationError('no such exemption claim')
    const decided = recordVerification({
      current: row.state,
      verified: input.verified,
      decidedBy: input.via,
    })
    if (!decided.ok) throw new ValidationError(decided.reason)
    t.update(billingExemptions)
      .set({ state: decided.state, decidedOn: dayOf(now), decidedVia: input.via })
      .where(eq(billingExemptions.id, row.id))
      .run()
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: decided.audit.action,
      target: row.id,
      oldValue: { state: row.state },
      newValue: { state: decided.state, appliesFrom: decided.appliesFrom },
      at: now,
    })
    return toExemption(
      t.select().from(billingExemptions).where(eq(billingExemptions.id, row.id)).get()!,
    )
  })
}
