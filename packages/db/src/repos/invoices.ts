/**
 * The billing screen's storage (spec 15, BIL-001, BIL-003, IVL-001, YBS-001).
 *
 * Every rule about what an invoice says and how a year adds up lives in
 * `@learning-hub/core/billing`: `invoice-list` owns the list's order, filters, search and paging,
 * `invoice-state` derives paid/due/overdue from facts, `annual-summary` owns the year's roll-up from
 * the stored rows. This file only reads and writes rows, so the screen and the tests agree.
 *
 * Rows only, on purpose: this tree has no payment provider, so `recordInvoice` records a charge
 * somebody else made. Nothing here charges, refunds or calls a provider.
 */
import { randomUUID } from 'node:crypto'
import { and, asc, eq, like } from 'drizzle-orm'
import type { ListableInvoice } from '@learning-hub/core/billing/invoice-list'
import type { SummaryInvoice } from '@learning-hub/core/billing/annual-summary'
import { getDb, type LearningHubDB } from '../client'
import { invoiceLines, invoices, workspaces } from '../schema'
import { withTransaction } from '../transaction'

export interface InvoiceLineInput {
  description: string
  quantity?: number
  unitMinor?: number
  amountMinor: number
}

export interface InvoiceInput {
  workspaceId: string
  /** The number the numbering family assigned; unique per workspace, never reused. */
  number: string
  kind?: 'invoice' | 'credit_note' | 'voided'
  periodStart: string
  periodEnd: string
  currency: string
  netMinor: number
  taxMinor: number
  totalMinor: number
  /** The credit the provider applied to this invoice, in minor units (#8083). */
  creditAppliedMinor?: number
  status?: string
  issuedAt: string
  dueAt?: string | null
  paidAt?: string | null
  buyerReference?: string | null
  disputeOpen?: boolean
  lines?: readonly InvoiceLineInput[]
}

export type InvoiceRow = typeof invoices.$inferSelect
export type InvoiceLineRow = typeof invoiceLines.$inferSelect

/** Record one invoice and its lines in one transaction, so a half-written invoice cannot exist. */
export function recordInvoice(
  input: InvoiceInput,
  opts: { db?: LearningHubDB; now?: string; id?: string } = {},
): { id: string; number: string } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const id = opts.id ?? `inv_${randomUUID()}`
  return withTransaction((tx) => {
    tx.insert(invoices)
      .values({
        id,
        workspaceId: input.workspaceId,
        number: input.number,
        kind: input.kind ?? 'invoice',
        periodStart: input.periodStart,
        periodEnd: input.periodEnd,
        currency: input.currency,
        netMinor: input.netMinor,
        taxMinor: input.taxMinor,
        totalMinor: input.totalMinor,
        creditAppliedMinor: input.creditAppliedMinor ?? 0,
        status: input.status ?? 'open',
        issuedAt: input.issuedAt,
        dueAt: input.dueAt ?? null,
        paidAt: input.paidAt ?? null,
        buyerReference: input.buyerReference ?? null,
        disputeOpen: input.disputeOpen ?? false,
        createdAt: now,
      })
      .run()
    const lines = input.lines ?? []
    if (lines.length > 0) {
      tx.insert(invoiceLines)
        .values(
          lines.map((line, position) => ({
            invoiceId: id,
            position,
            description: line.description,
            quantity: line.quantity ?? 1,
            unitMinor: line.unitMinor ?? line.amountMinor,
            amountMinor: line.amountMinor,
          })),
        )
        .run()
    }
    return { id, number: input.number }
  }, db)
}

/** Every stored invoice for a workspace, oldest first; the list's own order is the core's job. */
export function listInvoicesForWorkspace(
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): InvoiceRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(invoices)
    .where(eq(invoices.workspaceId, workspaceId))
    .orderBy(asc(invoices.issuedAt))
    .all()
}

/** The invoices whose issue date falls in one calendar year, as stored (YBS-001 reads the rows). */
export function invoicesForYear(
  workspaceId: string,
  year: number,
  opts: { db?: LearningHubDB } = {},
): InvoiceRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(invoices)
    .where(and(eq(invoices.workspaceId, workspaceId), like(invoices.issuedAt, `${year}-%`)))
    .orderBy(asc(invoices.issuedAt))
    .all()
}

/** One invoice with its lines, or null. */
export function getInvoiceWithLines(
  workspaceId: string,
  id: string,
  opts: { db?: LearningHubDB } = {},
): { invoice: InvoiceRow; lines: InvoiceLineRow[] } | null {
  const db = opts.db ?? getDb()
  const invoice = db
    .select()
    .from(invoices)
    .where(and(eq(invoices.workspaceId, workspaceId), eq(invoices.id, id)))
    .get()
  if (!invoice) return null
  const lines = db
    .select()
    .from(invoiceLines)
    .where(eq(invoiceLines.invoiceId, id))
    .orderBy(asc(invoiceLines.position))
    .all()
  return { invoice, lines }
}

/**
 * A stored row as the list surface reads it (IVL-001). `issuedOn` is the calendar date the row was
 * issued on; the list sorts and pages by that, and the amount is the row's gross total.
 */
export function asListable(row: InvoiceRow): ListableInvoice {
  return {
    number: row.number,
    issuedOn: row.issuedAt.slice(0, 10),
    status: row.status as ListableInvoice['status'],
    buyerReference: row.buyerReference ?? null,
    amountMinor: row.totalMinor,
  }
}

/** A stored row as the year roll-up reads it (YBS-001): net, tax and gross, with its kind. */
export function asSummaryInvoice(row: InvoiceRow): SummaryInvoice {
  return {
    number: row.number,
    issuedAt: row.issuedAt,
    currency: row.currency,
    netMinor: row.netMinor,
    taxMinor: row.taxMinor,
    grossMinor: row.totalMinor,
    kind: (row.kind as SummaryInvoice['kind']) ?? 'invoice',
    disputeOpen: row.disputeOpen,
  }
}

/**
 * Marks an invoice void (VOD-001). The row stays, the number stays consumed, and nothing is deleted:
 * the document is kept and marked, because a voided number that vanished is a gap nobody can read.
 *
 * Only the status moves. The decision that this invoice may be voided at all belongs to
 * `decideVoid` in `packages/core/src/billing/void-invoice.ts`, which the route calls first; this
 * function refuses a row that is already void or that belongs to another workspace rather than
 * trusting its caller.
 *
 * `opts.db` lets a caller that has to write beside this change - the audit rows that say who voided
 * it and which proof let it through - hand its transaction over, so the status and those rows
 * commit or roll back together.
 */
export function markInvoiceVoided(
  input: {
    workspaceId: string
    invoiceId: string
    now?: string
  },
  opts: { db?: LearningHubDB } = {},
): { ok: true; id: string; number: string } | { ok: false; reason: string } {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(invoices)
    .where(and(eq(invoices.id, input.invoiceId), eq(invoices.workspaceId, input.workspaceId)))
    .get()
  if (!row) return { ok: false, reason: 'no invoice with that id in this workspace' }
  if (row.status === 'void') return { ok: false, reason: 'this invoice is already void' }
  db.update(invoices).set({ status: 'void' }).where(eq(invoices.id, input.invoiceId)).run()
  return { ok: true, id: row.id, number: row.number }
}

/** The name the workspace goes by, which is what an invoice's buyer block prints; null when none is stored. */
export function workspaceDisplayName(
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): string | null {
  const db = opts.db ?? getDb()
  const row = db
    .select({ name: workspaces.name })
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId))
    .get()
  return row?.name ?? null
}
