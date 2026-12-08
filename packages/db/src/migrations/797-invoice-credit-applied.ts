import type { Migration } from './runner'

/**
 * An invoice says how much credit was applied to it (#8083). Number 797, allocated by main in
 * `docs/migrations/reserved.md`.
 *
 * `decideIssue` computed the credit the provider applied and the net due after it
 * (`packages/core/src/billing/records.ts:193-194`), the issue response returned both, and
 * `recordInvoice` stored neither: `invoices` had net, tax and gross and no credit at all. So an
 * invoice fully covered by credit read `unpaid` at its gross total on every screen, took a hand
 * settlement mark for money nobody owed, and would have carried a payment link for the full gross.
 *
 * One column, and one fact: what the provider applied. Net due stays arithmetic at read time
 * (`totalMinor - creditAppliedMinor`), so the two figures cannot disagree - a stored net due would
 * be a second answer to the same question.
 *
 * No backfill, and the default is the honest value: every row that exists was issued by a tree that
 * dropped the credit figure, so the credit it was issued with is not knowable from the row, and a
 * zero says "no credit recorded" rather than inventing one. A row issued from now on carries the
 * real figure because the writer passes it.
 *
 * Idempotent by shape: `addColumn` is a no-op where the column is already there and where the table
 * was never created, so a second run cannot fail.
 *
 * Not knowable from the repository: nothing. This migration reads no row and the result is the same
 * at any row count, including zero.
 */
export const invoiceCreditAppliedMigration: Migration = {
  id: 797,
  name: 'invoice-credit-applied',
  up(ctx) {
    ctx.addColumn('invoices', 'credit_applied_minor', 'INTEGER NOT NULL DEFAULT 0')
  },
}
