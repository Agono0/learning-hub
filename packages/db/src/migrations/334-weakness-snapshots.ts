/**
 * 334, weakness snapshots (lane A11, spec 46.06 MTC-605).
 *
 * The weakness page recomputes everything on each load and keeps no history, so a learner cannot see
 * whether leeches or confident misses are going down. One row per owner per day records the counts
 * that page already derives; the history is `(owner_id, day)`. Additive and idempotent.
 */
import type { Migration } from './runner'

export const weaknessSnapshotsMigration: Migration = {
  id: 334,
  name: 'weakness-snapshots',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "weakness_snapshots" (
      "id" TEXT PRIMARY KEY,
      "owner_id" TEXT NOT NULL,
      "day" TEXT NOT NULL,
      "taken_at" TEXT NOT NULL,
      "total_cards" INTEGER NOT NULL,
      "leech_count" INTEGER NOT NULL,
      "overconfident_cards" INTEGER NOT NULL,
      "leech_threshold" INTEGER NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "weakness_snapshots_owner_day_idx" ON "weakness_snapshots" ("owner_id", "day");`,
    )
  },
}
