import type { Migration, MigrationContext } from './runner'

/**
 * Price change announcements (PCN-001 and PCN-002, spec 15.99). Number 802, allocated by main in
 * `docs/migrations/reserved.md`.
 *
 * One table, and it holds only what a change states: the plan, the two amounts the change compares, the
 * currency, the announcement instant, the notice days given, the cancel URL if one was named, and who
 * announced it. It is not a price book (PLN-005): there is no current price for a plan, no unique key
 * that would let the newest row answer "what does this plan cost", and no `current` flag to grow one
 * from. A reader looking for a price finds nothing here.
 *
 * The effective instant is not stored - it is the announcement instant plus the notice days on the row,
 * which the module computes - and neither is the first affected renewal, because the subscription's next
 * renewal moves and a stored copy would go stale the day it moved.
 *
 * Additive and idempotent: the CREATE is guarded, so a database that already has the table (a fresh one
 * is created by `ensureSchemaTables` before this registry) is untouched.
 *
 * Not knowable from the repository: nothing. No row is read or written here.
 */
export const priceChangeAnnouncementsMigration: Migration = {
  id: 802,
  name: 'price-change-announcements',
  up(ctx: MigrationContext) {
    if (ctx.hasTable('price_change_announcements')) return
    ctx.raw.exec(`CREATE TABLE "price_change_announcements" (
      "id" text PRIMARY KEY NOT NULL,
      "workspace_id" text NOT NULL,
      "plan" text NOT NULL,
      "old_minor" integer NOT NULL,
      "new_minor" integer NOT NULL,
      "currency" text NOT NULL,
      "announced_at" text NOT NULL,
      "notice_days" integer NOT NULL,
      "cancel_url" text,
      "announced_by" text NOT NULL,
      "created_at" text NOT NULL
    );`)
    ctx.createIndex('price_change_announcements_plan_idx', 'price_change_announcements', [
      'workspace_id',
      'plan',
      'announced_at',
    ])
  },
}
