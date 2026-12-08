import type { Migration, MigrationContext } from './runner'

/**
 * Standing discounts (DSC-001 to DSC-003, spec 15.69). Number 803, allocated by main in
 * `docs/migrations/reserved.md`.
 *
 * One table holding the terms of a team grant: the kind, the value, the currency, the written reason,
 * an optional end date, who attached it and when, and how it ended. It stores no amount due, no net
 * price and no effective rate, because a discount plus a list price is a price and PLN-005 keeps
 * prices out of this tree; what a discount takes off an invoice is `discountAmountMinor`, computed
 * against the invoice's own net at read time.
 *
 * No `active` flag: active is `ended_at IS NULL` and today not past `ends_at`, read when it matters,
 * because a flag has to be flipped by a job that can miss and an end date that passed would keep
 * reading active.
 *
 * One-at-a-time (rule 4) is the transaction that ends the previous row and inserts the next one, not
 * a partial unique index - stated in the schema file and in `repos/standing-discounts`.
 *
 * Additive and idempotent: the CREATE is guarded, so a database that already has the table (a fresh
 * one is created by `ensureSchemaTables` before this registry) is untouched.
 *
 * Not knowable from the repository: nothing. No row is read or written here.
 */
export const standingDiscountsMigration: Migration = {
  id: 803,
  name: 'standing-discounts',
  up(ctx: MigrationContext) {
    if (ctx.hasTable('standing_discounts')) return
    ctx.raw.exec(`CREATE TABLE "standing_discounts" (
      "id" text PRIMARY KEY NOT NULL,
      "workspace_id" text NOT NULL,
      "kind" text NOT NULL,
      "value" integer NOT NULL,
      "currency" text NOT NULL,
      "reason" text NOT NULL,
      "ends_at" text,
      "attached_by" text NOT NULL,
      "attached_at" text NOT NULL,
      "ended_at" text,
      "ended_by" text,
      "ended_reason" text,
      "created_at" text NOT NULL
    );`)
    ctx.createIndex('standing_discounts_workspace_idx', 'standing_discounts', [
      'workspace_id',
      'attached_at',
    ])
  },
}
