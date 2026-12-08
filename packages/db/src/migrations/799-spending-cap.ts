import type { Migration, MigrationContext } from './runner'

/**
 * A spending cap per workspace, with the alerts it has already sent this period (SCP-001 to SCP-003,
 * spec 15.51). Number 799, allocated by main in `docs/migrations/reserved.md`.
 *
 * One table, and the shape is the module's rules rather than a guess:
 *
 * - `cap_minor` is nullable because a workspace with no cap is a real state, not a zero.
 * - `currency` sits beside the cap because `decideCapChange` refuses to carry a number over a
 *   currency change: a cap in one currency measured against spend in another means nothing.
 * - `period_start`/`period_end` sit beside `told_thresholds` and `ceiling_told` so the alert state
 *   invalidates itself at a period boundary. A row from the last period reads as "nothing told yet"
 *   with no write on the read path, which is what keeps a GET a GET.
 * - Nothing stores "paused": `pausedByCap` derives it from spend against the cap, so raising the cap
 *   lifts the pause without a second write and no flag can disagree with the numbers.
 *
 * Additive and idempotent: the CREATE is guarded, so a database that already has the table (a fresh
 * one is created by `ensureSchemaTables` before this registry) is untouched.
 *
 * Not knowable from the repository: nothing. No row is read or written here.
 */
export const spendingCapMigration: Migration = {
  id: 799,
  name: 'spending-cap',
  up(ctx: MigrationContext) {
    if (ctx.hasTable('spending_caps')) return
    ctx.raw.exec(`CREATE TABLE "spending_caps" (
      "workspace_id" text PRIMARY KEY NOT NULL,
      "cap_minor" integer,
      "currency" text NOT NULL,
      "period_start" text NOT NULL,
      "period_end" text NOT NULL,
      "told_thresholds" text NOT NULL,
      "ceiling_told" integer NOT NULL DEFAULT false,
      "updated_at" text NOT NULL,
      "updated_by" text NOT NULL
    );`)
    ctx.createIndex('spending_caps_period_idx', 'spending_caps', ['period_start'])
  },
}
