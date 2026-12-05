import type { Migration } from './runner'

/**
 * Slot 525, claimed in #1456 and recorded in `docs/migrations/reserved.md`. The planner day store.
 *
 * The fitted energy curve, the night guard preferences and the exam windows were per-device
 * localStorage, which meant a learner lost them on a new device and a second device disagreed with
 * the first. One row per key, value as the JSON the client already writes, so nothing about the
 * document shape changes in the move.
 *
 * The table is created empty: no backfill is possible from a browser's localStorage on the server,
 * and inventing defaults here would make an untouched row look like a choice the person made.
 */
export const plannerDayStoreMigration: Migration = {
  id: 525,
  name: 'planner-day-store',
  up(ctx) {
    if (ctx.hasTable('planner_day_store')) return
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS "planner_day_store" (
        "key" TEXT PRIMARY KEY NOT NULL,
        "value" TEXT NOT NULL,
        "updated_at" TEXT NOT NULL
      );
    `)
  },
}
