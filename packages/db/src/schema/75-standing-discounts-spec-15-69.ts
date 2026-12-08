import { sqliteTable as table, index, integer, text } from 'drizzle-orm/sqlite-core'

/**
 * Standing discounts on a workspace (DSC-001 to DSC-003, spec 15.69, migration 803).
 *
 * A standing discount is the team's own grant - the nonprofit rate, the grandfathered price - attached
 * to one workspace with a written reason and an optional end date, no code and no redemption.
 *
 * The table stores **the terms and never the resulting price**. A discount plus a list price is a
 * price, so nothing here holds an amount due, a net price or an effective rate: `discountAmountMinor`
 * computes what a discount takes off one invoice at read time, and the price it is taken off comes
 * from the invoice, not from here. A reader that wants to know what a workspace pays cannot get it
 * from this table alone, which is what keeps it out of the catalogue PLN-005 refuses.
 *
 * Two more things it does not hold:
 *
 * - **No `active` flag.** A discount is active while `ended_at` is null and today is not past
 *   `ends_at`; both are read at the moment they matter. A stored flag would have to be flipped by a
 *   job that can miss, and an end date that passed silently would keep reading active.
 * - **No replaced-by pointer.** Rule 4's replacement ends the previous row in the same transaction
 *   that inserts the next one, so the history is the rows in order and not a chain that can be broken
 *   by a half-written pair.
 *
 * One-at-a-time (rule 4) is a transaction invariant rather than a unique index: the replacement ends
 * the previous row and inserts the next in one transaction, and a partial unique index on
 * `(workspace_id) WHERE ended_at IS NULL` would say the same thing in the schema but could not be
 * written by hand into the DDL snapshot without guessing the generator's rendering for a partial
 * index. The guarantee is the transaction either way. Recorded here as a trade and not as a
 * preference: the index's rendering in a hand-written DDL snapshot cannot be verified without
 * running the test that regenerates it, and the partial unique index is the better form the day that
 * snapshot can be regenerated.
 */
export const standingDiscounts = table(
  'standing_discounts',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    /** `percent` or `fixed`. */
    kind: text('kind').notNull(),
    /** Percent (1-100) or a fixed amount in whole minor units, per the kind. */
    value: integer('value').notNull(),
    /** What a fixed amount is denominated in; a percent discount states it too, for the record. */
    currency: text('currency').notNull(),
    /** Rule 1: the written reason. "Special pricing" with no reason is a favour nobody can defend. */
    reason: text('reason').notNull(),
    /** Optional end date, `YYYY-MM-DD`; null means no stated end. */
    endsAt: text('ends_at'),
    /** Rule 2: the team member on the record. */
    attachedBy: text('attached_by').notNull(),
    attachedAt: text('attached_at').notNull(),
    endedAt: text('ended_at'),
    endedBy: text('ended_by'),
    /** Why it ended, or `replaced` when a new discount took its place (rule 4). */
    endedReason: text('ended_reason'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('standing_discounts_workspace_idx').on(t.workspaceId, t.attachedAt)],
)
