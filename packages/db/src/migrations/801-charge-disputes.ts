import type { Migration, MigrationContext } from './runner'

/**
 * Disputed charges and how they ended (CBK-001 to CBK-003, spec 15.97). Number 801, allocated by
 * main in `docs/migrations/reserved.md`.
 *
 * One table. The shape is the module's rules:
 *
 * - `provider_event_id` is unique, so a re-delivered webhook cannot open a second dispute for the same
 *   claim. That is the constraint version of rule 1, "only the provider's event opens a dispute".
 * - `evidence_deadline_on` is stored rather than recomputed, because the deadline is the provider's
 *   and missing it loses by default (rule 4).
 * - `repeat_flag` keeps rule 8's fraud signal on the row that raised it, rather than inferring it later
 *   from timestamps that a clock change can reorder.
 * - `money` and `outcome` stay null while open: a verdict written before the bank's is the clawback
 *   rule 2 refuses.
 *
 * Nothing here touches `invoices.dispute_open`. That column was read by the year roll-up and the
 * records list and written by nothing, so both said "not disputed" for every invoice; the mark is now
 * read from these rows at each of those surfaces instead of a flag that goes stale.
 *
 * Additive and idempotent: the CREATE is guarded, so a database that already has the table (a fresh
 * one is created by `ensureSchemaTables` before this registry) is untouched.
 *
 * Not knowable from the repository: nothing. No row is read or written here.
 */
export const chargeDisputesMigration: Migration = {
  id: 801,
  name: 'charge-disputes',
  up(ctx: MigrationContext) {
    if (ctx.hasTable('charge_disputes')) return
    ctx.raw.exec(`CREATE TABLE "charge_disputes" (
      "id" text PRIMARY KEY NOT NULL,
      "workspace_id" text NOT NULL,
      "invoice_id" text NOT NULL,
      "provider_event_id" text NOT NULL,
      "charge_reference" text NOT NULL,
      "amount_minor" integer NOT NULL,
      "currency" text NOT NULL,
      "reason_category" text NOT NULL,
      "state" text NOT NULL,
      "opened_on" text NOT NULL,
      "evidence_deadline_on" text NOT NULL,
      "refund_or_credit_in_flight" INTEGER NOT NULL DEFAULT 0,
      "repeat_flag" INTEGER NOT NULL DEFAULT 0,
      "outcome" text,
      "money" text,
      "closed_by" text,
      "closed_at" text,
      "created_at" text NOT NULL
    );`)
    ctx.createIndex('charge_disputes_event_idx', 'charge_disputes', ['provider_event_id'], {
      unique: true,
    })
    ctx.createIndex('charge_disputes_invoice_idx', 'charge_disputes', ['workspace_id', 'invoice_id'])
  },
}
