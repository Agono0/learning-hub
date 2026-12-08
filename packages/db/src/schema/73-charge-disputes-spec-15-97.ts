import { sqliteTable as table, index, integer, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

/**
 * Disputed charges and how they ended (CBK-001 to CBK-003, spec 15.97, migration 801).
 *
 * A dispute is the buyer's bank claiming a charge back. It is opened by the provider's event and by
 * nothing else, so the row that records it is keyed on that event.
 *
 * Four things this table deliberately does not hold:
 *
 * - **No `disputed` flag on the invoice.** The mark a screen shows is an open row in this table, read
 *   where it is needed. `invoices.dispute_open` exists and is read by the year roll-up and the records
 *   list, and nothing ever wrote it: both answered "not disputed" for every invoice ever issued, which
 *   is the same class of defect as two derivations of one fact disagreeing (#8083).
 * - **No clawed-back amount.** Rule 2: while a dispute is open the workspace keeps its entitlements
 *   and the amount is flagged, not taken back. A stored clawback would be the verdict arriving before
 *   the bank's.
 * - **No "owner was told" flag.** Rule 3's one notice is the `billing.dispute.opened` audit entry,
 *   appended in the same transaction as the row. A boolean beside it is a second answer to "was the
 *   owner told", and the two disagree the first time a notice fails to send.
 * - **No copied refund state.** Whether a refund or credit note is in flight (rule 6) is read from
 *   `refund_requests` and the invoice's applied credit at the moment it matters. A boolean frozen at
 *   opening is wrong as soon as a refund is approved behind it.
 *
 * `provider_event_id` is unique, so a re-delivered webhook cannot open a second dispute for the same
 * claim; `repeat_flag` records rule 8 - a second dispute while one was open is a fraud signal, kept
 * for review rather than silently folded in.
 */
export const chargeDisputes = table(
  'charge_disputes',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    invoiceId: text('invoice_id').notNull(),
    /** The provider's event id: the only thing that opens a dispute (rule 1), and unique. */
    providerEventId: text('provider_event_id').notNull(),
    /** The charge the provider says is disputed, as it named it. */
    chargeReference: text('charge_reference').notNull(),
    amountMinor: integer('amount_minor').notNull(),
    currency: text('currency').notNull(),
    /** The provider's reason category, verbatim. */
    reasonCategory: text('reason_category').notNull(),
    /** `open`, `won`, `lost` or `withdrawn`. */
    state: text('state').notNull(),
    openedOn: text('opened_on').notNull(),
    /** Rule 4: stored and shown, because missing it loses by default. */
    evidenceDeadlineOn: text('evidence_deadline_on').notNull(),
    /** Rule 6, as it stood at opening; the live answer is read from the refund rows. */
    refundOrCreditInFlight: integer('refund_or_credit_in_flight', { mode: 'boolean' })
      .notNull()
      .default(false),
    /** Rule 8: another dispute was open when this one arrived. */
    repeatFlag: integer('repeat_flag', { mode: 'boolean' }).notNull().default(false),
    outcome: text('outcome'),
    /** `charge-stands`, `charge-reversed` or `charge-reversed-with-credit-note`. */
    money: text('money'),
    closedBy: text('closed_by'),
    closedAt: text('closed_at'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('charge_disputes_event_idx').on(t.providerEventId),
    index('charge_disputes_invoice_idx').on(t.workspaceId, t.invoiceId),
  ],
)
