import { sqliteTable as table, index, integer, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

/**
 * Refund requests and their decisions (RFD-001 to RFD-003, spec 15.66, migration 800).
 *
 * A request is a recorded act on a paid or hand-settled invoice: one open request per invoice, a
 * reason, an optional partial amount, and no state change by itself.
 *
 * Three things this table deliberately does not hold:
 *
 * - **No `previous_reasons` array.** The rule is "after a refusal, a new request needs a new reason",
 *   and it is about every reason this invoice has ever carried, so it is derived from these rows. A
 *   copy on the newest row drifts the first time a writer forgets to append, and the drift is
 *   invisible because the newest row looks right.
 * - **No `refunded` or `partially-refunded` on the invoice.** That is arithmetic over the approved
 *   rows against the charge. It matters beyond tidiness: `invoices.status` feeds `recordPayState`,
 *   so a new status word would silently change what the records list and the settlements view answer
 *   about an invoice.
 * - **No running refunded total.** A stored total is a second answer that can disagree with the rows
 *   it summed.
 *
 * `idempotency_key` is unique, and that is what turns "a retry cannot double it" from a promise into
 * a constraint: a second insert with the same key fails instead of refunding twice.
 */
export const refundRequests = table(
  'refund_requests',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    invoiceId: text('invoice_id').notNull(),
    /** `open`, `approved` or `refused`. */
    state: text('state').notNull(),
    /** Why the owner is asking, in their own words. */
    reason: text('reason').notNull(),
    /** Null means the full charge. */
    requestedMinor: integer('requested_minor'),
    /** What was approved, when one was. */
    approvedMinor: integer('approved_minor'),
    /** The refusal, written for the owner, so a re-ask can state a new one. */
    refusalReason: text('refusal_reason'),
    /** `refund:<invoice>:<request>`, unique: a provider retry cannot refund twice. */
    idempotencyKey: text('idempotency_key'),
    filedBy: text('filed_by').notNull(),
    decidedBy: text('decided_by'),
    decidedAt: text('decided_at'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    index('refund_requests_invoice_idx').on(t.workspaceId, t.invoiceId),
    uniqueIndex('refund_requests_key_idx').on(t.idempotencyKey),
  ],
)
