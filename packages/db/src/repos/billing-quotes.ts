/**
 * Quotes before anyone subscribes (QTE-001 to QTE-003, spec 15.65): the rows.
 *
 * The decisions are the core's (`packages/core/src/billing/quotes.ts`): what a request must name,
 * that a quote cannot be issued from empty prices, and whether a stored quote is open, expired or
 * accepted. This file gives each decision a row and an audit entry in the same transaction.
 *
 * `billing_quotes` is not `invoices`. Nothing here writes an invoice row, takes a number from the
 * invoice sequence, records a payment method or starts a subscription: accepting a quote records the
 * day it was accepted and nothing else.
 *
 * The number is the workspace's own quote sequence (`Q-<year>-0001`), counted inside the same
 * transaction that inserts the row, so two quotes issued together cannot take the same number.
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
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { billingQuotes } from '../schema'
import { withTransaction } from '../transaction'
import { appendAuditEvent } from './workspace-audit-trail'

type Opts = { db?: LearningHubDB; now?: string }

export interface BillingQuoteRecord {
  id: string
  workspaceId: string
  number: string
  plan: string
  seats: number
  period: QuotePeriod
  currency: string
  lines: QuoteLine[]
  totalMinor: number
  /** The day the quote was issued, which is the day its prices were read (rule 2). */
  issuedOn: string
  expiresOn: string
  acceptedOn: string | null
  /** The state today: the expiry day itself is still open (rule 3). */
  state: QuoteState
}

function todayOf(now: string): string {
  return now.slice(0, 10)
}

function toRecord(row: typeof billingQuotes.$inferSelect, today: string): BillingQuoteRecord {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    number: row.number,
    plan: row.plan,
    seats: row.seats,
    period: row.period as QuotePeriod,
    currency: row.currency,
    lines: JSON.parse(row.lines) as QuoteLine[],
    totalMinor: row.totalMinor,
    issuedOn: row.issuedOn,
    expiresOn: row.expiresOn,
    acceptedOn: row.acceptedOn ?? null,
    state: quoteState({ accepted: row.acceptedOn !== null, expiresOn: row.expiresOn, today }),
  }
}

/** Every quote of a workspace, newest first, each with the state it is in today. */
export function listBillingQuotes(workspaceId: string, opts: Opts = {}): BillingQuoteRecord[] {
  const db = opts.db ?? getDb()
  const today = todayOf(opts.now ?? new Date().toISOString())
  return db
    .select()
    .from(billingQuotes)
    .where(eq(billingQuotes.workspaceId, workspaceId))
    .orderBy(desc(billingQuotes.issuedOn))
    .all()
    .map((row) => toRecord(row, today))
}

export interface IssueBillingQuoteInput {
  workspaceId: string
  /** The three choices the request must name (rule 1); a missing one is refused, never defaulted. */
  plan: string | null
  seats: number | null
  period: string | null
  /** The prices as the billing system answers them today (rule 2). Empty lines are a refusal. */
  pricedAt: { currency: string; lines: readonly QuoteLine[] }
  issuedBy: string
}

export function issueBillingQuote(
  input: IssueBillingQuoteInput,
  opts: Opts = {},
): BillingQuoteRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const today = todayOf(now)
  return withTransaction((t) => {
    const request = validateQuoteRequest({
      plan: input.plan,
      seats: input.seats,
      period: input.period,
    })
    if (!request.ok) throw new ValidationError(request.reason.key)
    const issued = issueQuote({
      request: request.request,
      pricedAt: input.pricedAt,
      issuedOn: today,
    })
    if (!issued.ok) throw new ValidationError(issued.reason.key)
    const existing = t
      .select({ id: billingQuotes.id })
      .from(billingQuotes)
      .where(eq(billingQuotes.workspaceId, input.workspaceId))
      .all()
    const row: typeof billingQuotes.$inferInsert = {
      id: `bq_${crypto.randomUUID()}`,
      workspaceId: input.workspaceId,
      number: `Q-${today.slice(0, 4)}-${String(existing.length + 1).padStart(4, '0')}`,
      plan: issued.document.plan,
      seats: issued.document.seats,
      period: issued.document.period,
      currency: issued.document.currency,
      lines: JSON.stringify(issued.document.lines),
      totalMinor: issued.document.totalMinor,
      issuedOn: issued.document.issuedOn,
      expiresOn: issued.document.expiresOn,
      acceptedOn: null,
      issuedBy: input.issuedBy,
      createdAt: now,
    }
    t.insert(billingQuotes).values(row).run()
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: input.issuedBy,
      action: 'billing.quote.issued',
      target: row.id!,
      newValue: { plan: row.plan, seats: row.seats, totalMinor: row.totalMinor },
      at: now,
    })
    return toRecord(
      t.select().from(billingQuotes).where(eq(billingQuotes.id, row.id!)).get()!,
      today,
    )
  }, db)
}

export interface AcceptBillingQuoteInput {
  workspaceId: string
  quoteId: string
  actorId: string
}

/**
 * Accept an open quote. Acceptance records the day and nothing else: no invoice is written and no
 * subscription starts (rule 4), which is why this is a state on the quote and not a billing action.
 */
export function acceptBillingQuote(
  input: AcceptBillingQuoteInput,
  opts: Opts = {},
): BillingQuoteRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const today = todayOf(now)
  return withTransaction((t) => {
    const row = t
      .select()
      .from(billingQuotes)
      .where(
        and(eq(billingQuotes.workspaceId, input.workspaceId), eq(billingQuotes.id, input.quoteId)),
      )
      .get()
    if (!row) throw new ValidationError('billing.quote.refusal.not-found')
    const decided = decideQuoteAcceptance({
      state: quoteState({ accepted: row.acceptedOn !== null, expiresOn: row.expiresOn, today }),
      plan: row.plan,
      seats: row.seats,
    })
    if (!decided.ok) throw new ValidationError(decided.reason.key)
    t.update(billingQuotes)
      .set({ acceptedOn: today })
      .where(eq(billingQuotes.id, row.id))
      .run()
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'billing.quote.accepted',
      target: row.id,
      newValue: { acceptedOn: today },
      at: now,
    })
    return toRecord(
      t.select().from(billingQuotes).where(eq(billingQuotes.id, row.id)).get()!,
      today,
    )
  }, db)
}
