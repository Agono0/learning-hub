import type { Migration } from './runner'

/**
 * Slot 553, renumbered from 527 at merge (main's 527 is review approvals); recorded in `docs/migrations/reserved.md`. The plan history
 * (spec 19.9 PLN-186): one row per thing that changed the plan, kept for the learner only. The row holds what
 * the core rules produce (`appendHistory`): its sequence number, the plan day it was made, the kind, the
 * sentence, the counts as JSON and the day the entry links to. Entries beyond the cap and older than a year are
 * deleted by the writer in the same transaction, so the table never grows past what the screen can show.
 *
 * Created empty. No backfill: nothing recorded the plan's past, and inventing entries would be wrong.
 */
export const planHistoryMigration: Migration = {
  id: 553,
  name: 'plan-history',
  up(ctx) {
    if (ctx.hasTable('plan_history')) return
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS "plan_history" (
        "seq" INTEGER PRIMARY KEY NOT NULL,
        "day" TEXT NOT NULL,
        "kind" TEXT NOT NULL,
        "summary" TEXT NOT NULL,
        "counts" TEXT NOT NULL,
        "link_day" TEXT NOT NULL,
        "created_at" TEXT NOT NULL
      );
    `)
    ctx.raw.exec(`CREATE INDEX IF NOT EXISTS "plan_history_day_idx" ON "plan_history" ("day");`)
  },
}
