/**
 * Refund requests: the rows and the decisions (RFD-001 to RFD-003, spec 15.66, migration 800).
 *
 * The decisions are the core's (`billing/refund-request`): one open request per invoice, the reason
 * rules, what an approval refunds and whether a provider step is needed, what a refusal keeps. This
 * file never re-decides them. It gives each decision a row and an audit entry in the same
 * transaction, so a screen can never show a state the trail does not have.
 *
 * Two facts the core cannot see live here, and both are read from the rows rather than stored:
 * the reasons this invoice has already carried (so a re-ask after a refusal needs a new one) and how
 * much of the charge has been refunded (so an approval cannot exceed what is left). A stored copy of
 * either would be a second answer that can disagree with the rows it came from.
 */
import { and, eq } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import {
  decideApproveRefund,
  decideFileRefundRequest,
  decideRefuseRefund,
  type RefundRequestRecord,
} from '@learning-hub/core/billing/refund-request'
import { deriveInvoicePayState, type InvoicePayState } from '@learning-hub/core/billing/pay-state'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { invoices, refundRequests } from '../schema'
import { appendAuditEvent } from './workspace-audit-trail'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB; now?: string }
type Row = typeof refundRequests.$inferSelect

export interface RefundRequestView extends RefundRequestRecord {
  invoiceNumber: string
  requestedMinor: number | null
  approvedMinor: number | null
  filedAt: string
}

function toRecord(row: Row, previousReasons: readonly string[]): RefundRequestRecord {
  return {
    id: row.id,
    invoiceId: row.invoiceId,
    state: row.state as RefundRequestRecord['state'],
    reason: row.reason,
    requestedMinor: row.requestedMinor,
    refusalReason: row.refusalReason ?? undefined,
    previousReasons,
  }
}

/** The invoice facts the decisions need, from the row and its refund rows. */
export function invoiceRefundFacts(
  workspaceId: string,
  invoiceId: string,
  opts: Opts = {},
): {
  payState: InvoicePayState
  chargedMinor: number
  alreadyRefundedMinor: number
  invoiceNumber: string
  rows: Row[]
} {
  const db = opts.db ?? getDb()
  const invoice = db
    .select()
    .from(invoices)
    .where(and(eq(invoices.workspaceId, workspaceId), eq(invoices.id, invoiceId)))
    .get()
  if (!invoice) throw new ValidationError('no such invoice')
  const rows = db
    .select()
    .from(refundRequests)
    .where(and(eq(refundRequests.workspaceId, workspaceId), eq(refundRequests.invoiceId, invoiceId)))
    .all()
  const alreadyRefundedMinor = rows
    .filter((row) => row.state === 'approved')
    .reduce((sum, row) => sum + (row.approvedMinor ?? 0), 0)
  return {
    payState: deriveInvoicePayState({
      kind: invoice.kind,
      status: invoice.status,
      paidAt: invoice.paidAt,
      totalMinor: invoice.totalMinor,
      creditAppliedMinor: invoice.creditAppliedMinor,
    }),
    chargedMinor: invoice.totalMinor,
    alreadyRefundedMinor,
    invoiceNumber: invoice.number,
    rows,
  }
}

/** Every request in the workspace, newest first, with the reasons each invoice has carried. */
export function listRefundRequests(workspaceId: string, opts: Opts = {}): RefundRequestView[] {
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(refundRequests)
    .where(eq(refundRequests.workspaceId, workspaceId))
    .all()
  const numbers = new Map(
    db
      .select()
      .from(invoices)
      .where(eq(invoices.workspaceId, workspaceId))
      .all()
      .map((invoice) => [invoice.id, invoice.number]),
  )
  const byInvoice = new Map<string, string[]>()
  for (const row of rows) {
    const seen = byInvoice.get(row.invoiceId) ?? []
    byInvoice.set(row.invoiceId, [...seen, row.reason])
  }
  return rows
    .map((row) => ({
      ...toRecord(
        row,
        (byInvoice.get(row.invoiceId) ?? []).filter((reason) => reason !== row.reason),
      ),
      invoiceNumber: numbers.get(row.invoiceId) ?? row.invoiceId,
      requestedMinor: row.requestedMinor,
      approvedMinor: row.approvedMinor,
      filedAt: row.createdAt,
    }))
    .sort((a, b) => (a.filedAt < b.filedAt ? 1 : -1))
}

export interface FileRefundInput {
  workspaceId: string
  actorId: string
  invoiceId: string
  reason: string
  requestedMinor: number | null
}

/** File a request. Nothing about the invoice changes here; the request is the record. */
export function fileRefundRequest(input: FileRefundInput, opts: Opts = {}): { id: string } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const facts = invoiceRefundFacts(input.workspaceId, input.invoiceId, { db: t })
    const decided = decideFileRefundRequest({
      invoice: {
        id: input.invoiceId,
        payState: facts.payState,
        chargedMinor: facts.chargedMinor,
      },
      existing: facts.rows.map((row) => toRecord(row, [])),
      reason: input.reason,
      requestedMinor: input.requestedMinor,
    })
    if (!decided.ok) throw new ValidationError(decided.reason)
    const id = `rfr_${randomUUID()}`
    t.insert(refundRequests)
      .values({
        id,
        workspaceId: input.workspaceId,
        invoiceId: input.invoiceId,
        state: 'open',
        reason: input.reason.trim(),
        requestedMinor: input.requestedMinor,
        approvedMinor: null,
        refusalReason: null,
        idempotencyKey: null,
        filedBy: input.actorId,
        decidedBy: null,
        decidedAt: null,
        createdAt: now,
      })
      .run()
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'billing.refund.requested',
      target: id,
      newValue: {
        invoiceId: input.invoiceId,
        invoiceNumber: facts.invoiceNumber,
        requestedMinor: input.requestedMinor,
      },
      at: now,
    })
    return { id }
  })
}

export interface DecideRefundInput {
  workspaceId: string
  actorId: string
  requestId: string
  /** Approve with an amount, approve as asked (`null`), or refuse with a reason. */
  decision: { kind: 'approve'; approvedMinor: number | null } | { kind: 'refuse'; reason: string }
}

/**
 * Approve or refuse one request.
 *
 * An approval records the idempotency key the core derived, and the unique column is what refuses a
 * second one: the insert cannot succeed twice for the same request, so a retried approval fails
 * loudly rather than refunding twice. The invoice itself is not written - the refunded state is the
 * approved rows against the charge, which the summary derives.
 */
export function decideRefundRequest(
  input: DecideRefundInput,
  opts: Opts = {},
): { state: 'approved' | 'refused'; approvedMinor: number | null } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const row = t
      .select()
      .from(refundRequests)
      .where(
        and(eq(refundRequests.workspaceId, input.workspaceId), eq(refundRequests.id, input.requestId)),
      )
      .get()
    if (!row) throw new ValidationError('no such refund request')
    const facts = invoiceRefundFacts(input.workspaceId, row.invoiceId, { db: t })
    const request = toRecord(row, [])

    if (input.decision.kind === 'refuse') {
      const decided = decideRefuseRefund({ request, reason: input.decision.reason })
      if (!decided.ok) throw new ValidationError(decided.reason)
      t.update(refundRequests)
        .set({
          state: 'refused',
          refusalReason: input.decision.reason.trim(),
          decidedBy: input.actorId,
          decidedAt: now,
        })
        .where(eq(refundRequests.id, row.id))
        .run()
      appendAuditEvent(t, {
        workspaceId: input.workspaceId,
        actor: input.actorId,
        action: 'billing.refund.refused',
        target: row.id,
        newValue: { invoiceNumber: facts.invoiceNumber, reason: input.decision.reason.trim() },
        at: now,
      })
      return { state: 'refused' as const, approvedMinor: null }
    }

    const decided = decideApproveRefund({
      request,
      invoice: {
        payState: facts.payState,
        chargedMinor: facts.chargedMinor,
        alreadyRefundedMinor: facts.alreadyRefundedMinor,
      },
      approvedMinor: input.decision.approvedMinor,
    })
    if (!decided.ok) throw new ValidationError(decided.reason)
    const taken = t
      .select()
      .from(refundRequests)
      .where(eq(refundRequests.idempotencyKey, decided.idempotencyKey))
      .get()
    if (taken) throw new ValidationError('this refund was already recorded')
    t.update(refundRequests)
      .set({
        state: 'approved',
        approvedMinor: decided.refundMinor,
        idempotencyKey: decided.idempotencyKey,
        decidedBy: input.actorId,
        decidedAt: now,
      })
      .where(eq(refundRequests.id, row.id))
      .run()
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'billing.refund.approved',
      target: row.id,
      newValue: {
        invoiceNumber: facts.invoiceNumber,
        refundMinor: decided.refundMinor,
        partial: decided.partial,
        providerStep: decided.providerStep,
      },
      at: now,
    })
    return { state: 'approved' as const, approvedMinor: decided.refundMinor }
  })
}
