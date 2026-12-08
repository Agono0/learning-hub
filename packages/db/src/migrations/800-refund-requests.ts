import type { Migration, MigrationContext } from './runner'

/**
 * Refund requests and their decisions (RFD-001 to RFD-003, spec 15.66). Number 800, allocated by
 * main in `docs/migrations/reserved.md`.
 *
 * One table. The shape is the module's rules:
 *
 * - `requested_minor` is nullable because null means "the full charge", which is a different
 *   statement from a zero.
 * - `refusal_reason` sits on the refused row, because the "a new request needs a new reason" rule is
 *   read from every reason this invoice has carried - and those are the rows, not a copy.
 * - `idempotency_key` is unique, which is what makes "a provider retry cannot double it" a
 *   constraint rather than a promise: a second insert with the same key fails instead of refunding
 *   twice. SQLite allows several NULLs in a unique index, so the open and refused rows are unaffected.
 * - Nothing here touches `invoices.status`: the refunded state is arithmetic over the approved rows,
 *   and `invoices.status` feeds `recordPayState`, so a new status word would silently change what the
 *   records list and the settlements view answer about an invoice.
 *
 * Additive and idempotent: the CREATE is guarded, so a database that already has the table (a fresh
 * one is created by `ensureSchemaTables` before this registry) is untouched.
 *
 * Not knowable from the repository: nothing. No row is read or written here.
 */
export const refundRequestsMigration: Migration = {
  id: 800,
  name: 'refund-requests',
  up(ctx: MigrationContext) {
    if (ctx.hasTable('refund_requests')) return
    ctx.raw.exec(`CREATE TABLE "refund_requests" (
      "id" text PRIMARY KEY NOT NULL,
      "workspace_id" text NOT NULL,
      "invoice_id" text NOT NULL,
      "state" text NOT NULL,
      "reason" text NOT NULL,
      "requested_minor" integer,
      "approved_minor" integer,
      "refusal_reason" text,
      "idempotency_key" text,
      "filed_by" text NOT NULL,
      "decided_by" text,
      "decided_at" text,
      "created_at" text NOT NULL
    );`)
    ctx.createIndex('refund_requests_invoice_idx', 'refund_requests', ['workspace_id', 'invoice_id'])
    ctx.createIndex('refund_requests_key_idx', 'refund_requests', ['idempotency_key'], {
      unique: true,
    })
  },
}
