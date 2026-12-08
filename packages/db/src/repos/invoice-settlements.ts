/**
 * Invoices settled by hand (MKP-001 to MKP-003, spec 15.64): the rows and the transaction.
 *
 * The decisions are the core's (`settle-by-hand`): who may mark, what state an invoice must be in,
 * which methods exist, that a date cannot be in the future. This file never re-decides them. It
 * gives each decision a row and an audit entry in the same transaction, so the screen can never show
 * a mark the trail does not have.
 *
 * `invoices.paid_at` is the provider's fact and is never written here. The hand mark is its own
 * row, and `handSettledOn` answers the one question the list and summary ask of it: on what day did
 * the owner say the money arrived, if the newest event for this invoice is a mark and not a reversal.
 */
import { and, eq, sql } from 'drizzle-orm'
import {
  deriveInvoicePayState,
  type InvoicePayState,
} from '@learning-hub/core/billing/pay-state'
import {
  decideMarkSettled,
  decideUnmark,
  reconciliationNote,
  type SettlementMethod,
} from '@learning-hub/core/billing/settle-by-hand'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { invoiceSettlements, invoices } from '../schema'
import { appendAuditEvent } from './workspace-audit-trail'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB; now?: string }

// The state is core's, not a fourth spelling of it (#8083). This file used to declare its own
// four-member copy, which is how a credit note came to read `void` here and `unpaid` on the records
// list for the same row.
export type { InvoicePayState } from '@learning-hub/core/billing/pay-state'

export interface InvoiceSettlementRecord {
  id: string
  invoiceId: string
  kind: 'settlement' | 'settlement-reversal'
  method: SettlementMethod
  settledOn: string
  referenceNote: string | null
  actorId: string
  recordedAt: string
}

function toRecord(row: typeof invoiceSettlements.$inferSelect): InvoiceSettlementRecord {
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

/** Every event on one invoice, oldest first (insertion order, so two events in one millisecond keep theirs). */
export function listInvoiceSettlements(
  workspaceId: string,
  invoiceId: string,
  opts: Opts = {},
): InvoiceSettlementRecord[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(invoiceSettlements)
    .where(
      and(
        eq(invoiceSettlements.workspaceId, workspaceId),
        eq(invoiceSettlements.invoiceId, invoiceId),
      ),
    )
    .orderBy(sql`rowid`)
    .all()
    .map(toRecord)
}

/**
 * For each invoice of a workspace whose newest event is a mark: the day it was marked settled.
 * Invoices with no event, or whose newest event is a reversal, are absent.
 */
export function handSettledDays(workspaceId: string, opts: Opts = {}): Map<string, string> {
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(invoiceSettlements)
    .where(eq(invoiceSettlements.workspaceId, workspaceId))
    .orderBy(sql`rowid`)
    .all()
  const latest = new Map<string, typeof invoiceSettlements.$inferSelect>()
  for (const row of rows) latest.set(row.invoiceId, row)
  const out = new Map<string, string>()
  for (const [invoiceId, row] of latest)
    if (row.kind === 'settlement') out.set(invoiceId, row.settledOn)
  return out
}

function invoiceOf(workspaceId: string, invoiceId: string, db: LearningHubDB) {
  const invoice = db
    .select()
    .from(invoices)
    .where(and(eq(invoices.workspaceId, workspaceId), eq(invoices.id, invoiceId)))
    .get()
  if (!invoice) throw new ValidationError('no such invoice')
  return invoice
}

/**
 * The invoice's payment state, derived from the rows rather than stored twice (MKP-002 rule 3).
 * A voided invoice and a credit note take no mark; a provider-paid invoice is paid, and if it also
 * carries a hand mark the reconciliation note says the money may have arrived twice.
 */
export function invoiceSettlementState(
  workspaceId: string,
  invoiceId: string,
  opts: Opts = {},
): {
  payState: InvoicePayState
  handSettled: boolean
  providerPaid: boolean
  reconciliation: string | null
} {
  const db = opts.db ?? getDb()
  const invoice = invoiceOf(workspaceId, invoiceId, db)
  const handSettled = handSettledDays(workspaceId, { db }).has(invoiceId)
  const providerPaid = Boolean(invoice.paidAt)
  const payState: InvoicePayState = deriveInvoicePayState({
    kind: invoice.kind,
    status: invoice.status,
    paidAt: invoice.paidAt,
    handSettled,
    totalMinor: invoice.totalMinor,
    creditAppliedMinor: invoice.creditAppliedMinor,
  })
  return {
    payState,
    handSettled,
    providerPaid,
    reconciliation: reconciliationNote({ handSettled, providerPaid }),
  }
}

export interface MarkSettledInput {
  workspaceId: string
  invoiceId: string
  actorId: string
  actorIsOwner: boolean
  /** The owner's explicit confirmation of this change; the core refuses a mark without it. */
  confirmed: boolean
  method: string
  settledOn: string
  referenceNote?: string
}

export function markInvoiceSettled(
  input: MarkSettledInput,
  opts: Opts = {},
): InvoiceSettlementRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const state = invoiceSettlementState(input.workspaceId, input.invoiceId, { db: t })
    const decided = decideMarkSettled({
      actorIsOwner: input.actorIsOwner,
      reauthenticated: input.confirmed,
      invoice: { payState: state.payState, paidByProvider: state.providerPaid },
      method: input.method,
      settledOn: input.settledOn,
      referenceNote: input.referenceNote,
      now,
    })
    if (!decided.ok) throw new ValidationError(decided.reason)
    const note = input.referenceNote?.trim()
    const row: typeof invoiceSettlements.$inferInsert = {
      id: `ist_${crypto.randomUUID()}`,
      workspaceId: input.workspaceId,
      invoiceId: input.invoiceId,
      kind: 'settlement',
      method: decided.audit.method,
      settledOn: decided.audit.settledOn,
      referenceNote: note ? note : null,
      actorId: input.actorId,
      recordedAt: now,
    }
    t.insert(invoiceSettlements).values(row).run()
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'billing.invoice.settled_by_hand',
      target: input.invoiceId,
      newValue: { method: row.method, settledOn: row.settledOn },
      at: now,
    })
    return toRecord(
      t.select().from(invoiceSettlements).where(eq(invoiceSettlements.id, row.id)).get()!,
    )
  }, db)
}

export interface ReverseSettlementInput {
  workspaceId: string
  invoiceId: string
  actorId: string
  actorIsOwner: boolean
  confirmed: boolean
  reason: string
}

/** Removing the mark appends a reversal; the first row is never deleted (MKP-003 rule 3). */
export function reverseInvoiceSettlement(
  input: ReverseSettlementInput,
  opts: Opts = {},
): InvoiceSettlementRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const state = invoiceSettlementState(input.workspaceId, input.invoiceId, { db: t })
    const decided = decideUnmark({
      actorIsOwner: input.actorIsOwner,
      reauthenticated: input.confirmed,
      // A provider-paid invoice that also carries a mark can still have the mark removed.
      payState: state.handSettled && state.payState !== 'void' ? 'hand-settled' : state.payState,
      reason: input.reason,
    })
    if (!decided.ok) throw new ValidationError(decided.reason)
    const last = t
      .select()
      .from(invoiceSettlements)
      .where(
        and(
          eq(invoiceSettlements.workspaceId, input.workspaceId),
          eq(invoiceSettlements.invoiceId, input.invoiceId),
          eq(invoiceSettlements.kind, 'settlement'),
        ),
      )
      .orderBy(sql`rowid desc`)
      .get()
    if (!last) throw new ValidationError('only a hand-settled invoice can be unmarked')
    const row: typeof invoiceSettlements.$inferInsert = {
      id: `ist_${crypto.randomUUID()}`,
      workspaceId: input.workspaceId,
      invoiceId: input.invoiceId,
      kind: 'settlement-reversal',
      method: last.method,
      settledOn: last.settledOn,
      referenceNote: decided.audit.reason,
      actorId: input.actorId,
      recordedAt: now,
    }
    t.insert(invoiceSettlements).values(row).run()
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'billing.invoice.settlement_reversed',
      target: input.invoiceId,
      oldValue: { settledOn: last.settledOn },
      newValue: { reason: decided.audit.reason },
      at: now,
    })
    return toRecord(
      t.select().from(invoiceSettlements).where(eq(invoiceSettlements.id, row.id)).get()!,
    )
  }, db)
}
