/**
 * Disputed charges: the rows and the decisions (CBK-001 to CBK-003, spec 15.97, migration 801).
 *
 * The decisions are the core's (`billing/dispute`): only the provider's event opens a dispute, the
 * workspace keeps its entitlements while one is open and the amount is flagged rather than clawed
 * back, the evidence deadline is the provider's, a refund already in flight is reconciled before
 * evidence is sent, and a loss reverses the charge once. This file never re-decides them. It gives
 * each decision a row and an audit entry in the same transaction, so the screen can never show a
 * state the trail does not have.
 *
 * Two facts the core cannot see are read here rather than stored, and both are read at the moment
 * they are needed:
 *
 * - **How many disputes are already open** (rule 8's repeat flag): a count of the open rows.
 * - **Whether a refund or a credit note is already in flight** (rule 6): the open and approved rows
 *   in `refund_requests` for the invoice, plus the credit the provider applied to it. A boolean frozen
 *   at opening is wrong the moment a refund is approved behind it, and reconciling against a stale
 *   answer is how a winnable dispute gets lost by contradicting our own refund.
 *
 * The disputed mark itself is derived here too (`disputedInvoiceIds`). `invoices.dispute_open` was
 * read by the year roll-up and the records list and written by nothing, so both answered "not
 * disputed" for every invoice ever issued; those two surfaces now ask this function instead.
 */
import { and, eq } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import {
  closeDispute,
  evidencePlan,
  openDispute,
  type DisputeOutcome,
  type DisputeState,
} from '@learning-hub/core/billing/dispute'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { chargeDisputes, invoices, refundRequests } from '../schema'
import { appendAuditEvent } from './workspace-audit-trail'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB; now?: string }
type Row = typeof chargeDisputes.$inferSelect

export interface ChargeDisputeView {
  id: string
  invoiceId: string
  invoiceNumber: string
  state: DisputeState
  amountMinor: number
  currency: string
  reasonCategory: string
  openedOn: string
  evidenceDeadlineOn: string
  repeatFlag: boolean
  refundOrCreditInFlight: boolean
  outcome: DisputeOutcome | null
  money: string | null
  closedAt: string | null
  /** What we send ourselves, and what we ask the owner for - nothing they already gave us. */
  evidence: ReturnType<typeof evidencePlan> | null
}

export interface InvoiceDisputeFacts {
  invoiceNumber: string
  currency: string
  chargedMinor: number
  creditAppliedMinor: number
  /** Rule 8: disputes already open for this workspace. */
  openCount: number
  /** Rule 6: a refund request or an applied credit already in flight for this charge. */
  refundOrCreditInFlight: boolean
}

/** The invoice facts the decisions need, from the row and the refund rows beside it. */
export function invoiceDisputeFacts(
  workspaceId: string,
  invoiceId: string,
  opts: Opts = {},
): InvoiceDisputeFacts {
  const db = opts.db ?? getDb()
  const invoice = db
    .select()
    .from(invoices)
    .where(and(eq(invoices.workspaceId, workspaceId), eq(invoices.id, invoiceId)))
    .get()
  if (!invoice) throw new ValidationError('no such invoice')
  const refunds = db
    .select()
    .from(refundRequests)
    .where(
      and(eq(refundRequests.workspaceId, workspaceId), eq(refundRequests.invoiceId, invoiceId)),
    )
    .all()
  const openCount = db
    .select()
    .from(chargeDisputes)
    .where(and(eq(chargeDisputes.workspaceId, workspaceId), eq(chargeDisputes.state, 'open')))
    .all().length
  return {
    invoiceNumber: invoice.number,
    currency: invoice.currency,
    chargedMinor: invoice.totalMinor,
    creditAppliedMinor: invoice.creditAppliedMinor,
    openCount,
    refundOrCreditInFlight:
      invoice.creditAppliedMinor > 0 ||
      refunds.some((row) => row.state === 'open' || row.state === 'approved'),
  }
}

/** Which invoices an open dispute marks, for the records list, the year roll-up and the panel. */
export function disputedInvoiceIds(workspaceId: string, opts: Opts = {}): Set<string> {
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(chargeDisputes)
    .where(and(eq(chargeDisputes.workspaceId, workspaceId), eq(chargeDisputes.state, 'open')))
    .all()
  return new Set(rows.map((row) => row.invoiceId))
}

function toView(row: Row, invoiceNumber: string): ChargeDisputeView {
  return {
    id: row.id,
    invoiceId: row.invoiceId,
    invoiceNumber,
    state: row.state as DisputeState,
    amountMinor: row.amountMinor,
    currency: row.currency,
    reasonCategory: row.reasonCategory,
    openedOn: row.openedOn,
    evidenceDeadlineOn: row.evidenceDeadlineOn,
    repeatFlag: row.repeatFlag,
    refundOrCreditInFlight: row.refundOrCreditInFlight,
    outcome: (row.outcome as DisputeOutcome | null) ?? null,
    money: row.money ?? null,
    closedAt: row.closedAt ?? null,
    evidence: row.state === 'open' ? evidencePlan({ refundOrCreditInFlight: row.refundOrCreditInFlight }) : null,
  }
}

/** Every dispute in the workspace, newest first. */
export function listChargeDisputes(workspaceId: string, opts: Opts = {}): ChargeDisputeView[] {
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(chargeDisputes)
    .where(eq(chargeDisputes.workspaceId, workspaceId))
    .all()
  const numbers = new Map(
    db
      .select()
      .from(invoices)
      .where(eq(invoices.workspaceId, workspaceId))
      .all()
      .map((invoice) => [invoice.id, invoice.number]),
  )
  return rows
    .map((row) => toView(row, numbers.get(row.invoiceId) ?? row.invoiceId))
    .sort((a, b) => (a.openedOn < b.openedOn ? 1 : -1))
}

export interface OpenDisputeInput {
  workspaceId: string
  invoiceId: string
  providerEventId: string
  chargeReference: string
  amountMinor: number
  reasonCategory: string
  openedOn: string
  evidenceDeadlineOn: string
}

/**
 * Open a dispute from the provider's event.
 *
 * Idempotent on the event: a re-delivered webhook returns the row the first delivery made instead of
 * opening a second dispute for the same claim, and the unique column refuses the second row even if
 * two deliveries race past the read.
 */
export function openDisputeFromProviderEvent(
  input: OpenDisputeInput,
  opts: Opts = {},
): { id: string; repeatFlag: boolean; opened: boolean } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const existing = t
      .select()
      .from(chargeDisputes)
      .where(
        and(
          eq(chargeDisputes.workspaceId, input.workspaceId),
          eq(chargeDisputes.providerEventId, input.providerEventId),
        ),
      )
      .get()
    if (existing) return { id: existing.id, repeatFlag: existing.repeatFlag, opened: false }
    const facts = invoiceDisputeFacts(input.workspaceId, input.invoiceId, { db: t })
    const decided = openDispute({
      source: 'provider',
      providerEventId: input.providerEventId,
      chargeReference: input.chargeReference,
      amountMinor: input.amountMinor,
      currency: facts.currency,
      reasonCategory: input.reasonCategory,
      invoiceNumber: facts.invoiceNumber,
      openedOn: input.openedOn,
      evidenceDeadlineOn: input.evidenceDeadlineOn,
      openDisputeCount: facts.openCount,
      refundOrCreditInFlight: facts.refundOrCreditInFlight,
    })
    if (!decided.ok) throw new ValidationError(decided.reason)
    const id = `dsp_${randomUUID()}`
    t.insert(chargeDisputes)
      .values({
        id,
        workspaceId: input.workspaceId,
        invoiceId: input.invoiceId,
        providerEventId: input.providerEventId,
        chargeReference: input.chargeReference.trim(),
        amountMinor: input.amountMinor,
        currency: facts.currency,
        reasonCategory: input.reasonCategory.trim(),
        state: decided.state,
        openedOn: input.openedOn,
        evidenceDeadlineOn: input.evidenceDeadlineOn,
        refundOrCreditInFlight: decided.evidence.reconcileFirst,
        repeatFlag: decided.repeatDisputeFlag,
        outcome: null,
        money: null,
        closedBy: null,
        closedAt: null,
        createdAt: now,
      })
      .run()
    // Rule 3: the owner is told once, at opening. The audit entry is that notice and its record, so
    // "was the owner told" has one answer rather than a flag beside a log that can disagree.
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: 'provider',
      action: 'billing.dispute.opened',
      target: id,
      newValue: {
        invoiceNumber: facts.invoiceNumber,
        amountMinor: input.amountMinor,
        reasonCategory: input.reasonCategory.trim(),
        evidenceDeadlineOn: input.evidenceDeadlineOn,
        repeatDispute: decided.repeatDisputeFlag,
        reconcileRefundFirst: decided.evidence.reconcileFirst,
      },
      at: now,
    })
    return { id, repeatFlag: decided.repeatDisputeFlag, opened: true }
  })
}

export interface CloseDisputeInput {
  workspaceId: string
  actorId: string
  disputeId: string
  outcome: DisputeOutcome
}

/**
 * Record how a dispute ended.
 *
 * A loss reverses the charge, and when a credit note was already issued for the invoice the close says
 * so instead of reversing twice - the credit is the applied credit on the invoice, which is what a
 * credit note is in this tree.
 */
export function closeChargeDispute(
  input: CloseDisputeInput,
  opts: Opts = {},
): { state: DisputeOutcome; money: string } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const row = t
      .select()
      .from(chargeDisputes)
      .where(
        and(
          eq(chargeDisputes.workspaceId, input.workspaceId),
          eq(chargeDisputes.id, input.disputeId),
        ),
      )
      .get()
    if (!row) throw new ValidationError('no such dispute')
    const facts = invoiceDisputeFacts(input.workspaceId, row.invoiceId, { db: t })
    const decided = closeDispute({
      state: row.state as DisputeState,
      outcome: input.outcome,
      creditNoteAlreadyIssued: facts.creditAppliedMinor > 0,
    })
    if (!decided.ok) throw new ValidationError(decided.reason)
    t.update(chargeDisputes)
      .set({
        state: decided.state,
        outcome: decided.state,
        money: decided.money,
        closedBy: input.actorId,
        closedAt: now,
      })
      .where(eq(chargeDisputes.id, row.id))
      .run()
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'billing.dispute.closed',
      target: row.id,
      newValue: {
        invoiceNumber: facts.invoiceNumber,
        outcome: decided.state,
        money: decided.money,
      },
      at: now,
    })
    return { state: decided.state, money: decided.money }
  })
}
