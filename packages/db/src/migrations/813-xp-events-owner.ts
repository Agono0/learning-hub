import type { Migration, MigrationContext } from './runner'

/**
 * 813, XP belongs to the learner who earned it (#8276). Number allocated in
 * `docs/migrations/reserved.md`.
 *
 * `xp_events` carries `source`, `amount`, `meta`, `dedupe_key` and `created_at` and no owner at all,
 * so the table holds one install's total and no reader can ask whose XP this is. Worse, the one
 * partial unique index on `(source, dedupe_key)` is install-wide: the lesson award keys
 * `lesson:<lessonId>`, so the second learner in a workspace to complete a lesson inserts nothing -
 * the index turns the award into a no-op by design - and the route still answers `xpEarned` with the
 * points, because it reports the learner's own completion state rather than the write it made.
 *
 * This is the column and the key split, and nothing else. No producer passes an owner yet, so every
 * row written between this migration and the wiring that follows has `owner_id` NULL and behaves
 * exactly as it does today: the install's own key still dedupes install-wide, because that is what
 * the NULL half of the split says. The wiring (every `awardXp` call site passing its seat, the lesson
 * key naming the learner, and the response reporting what was inserted) is the next change and needs
 * this one first, or a producer writing an owner would still collide on the old key.
 *
 * **No backfill, and the consequence is stated rather than hidden:** a row written before the column
 * belongs to no seat, and the honest answer is that it is the install's, not a learner's. Guessing a
 * learner from `meta` would put one person's points on another person's profile, and `meta` is
 * free-form by design, so there is nothing to join. A one-seat install's pre-813 rows are its own
 * history and the NULL half of the index keeps them deduplicated; a multi-seat install's are a total
 * nobody can split, which is what the issue said when it was filed.
 *
 * Additive and idempotent by shape: the column is added only when missing, the old index is dropped
 * with `IF EXISTS`, and both new indexes are created with `IF NOT EXISTS`.
 */
const MIGRATION = 'xp-events-owner'

export const xpEventsOwnerMigration: Migration = {
  id: 813,
  name: MIGRATION,
  up(ctx: MigrationContext) {
    if (!ctx.hasTable('xp_events')) return
    ctx.addColumn('xp_events', 'owner_id', 'TEXT')
    // The install-wide key becomes two keys, the split 780, 782, 783, 787 and 804-807 use: SQLite
    // treats every NULL as distinct, so one index over `(owner_id, source, dedupe_key)` would stop
    // constraining the install's own rows entirely.
    ctx.raw.exec(`DROP INDEX IF EXISTS "xp_events_dedupe_idx";`)
    ctx.raw.exec(`CREATE UNIQUE INDEX IF NOT EXISTS "xp_events_dedupe_install_uq"
      ON "xp_events" ("source", "dedupe_key")
      WHERE "dedupe_key" IS NOT NULL AND "owner_id" IS NULL;`)
    ctx.raw.exec(`CREATE UNIQUE INDEX IF NOT EXISTS "xp_events_dedupe_owner_uq"
      ON "xp_events" ("owner_id", "source", "dedupe_key")
      WHERE "dedupe_key" IS NOT NULL AND "owner_id" IS NOT NULL;`)
    // The read a per-person XP total and a per-person leaderboard row both need.
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "xp_events_owner_idx" ON "xp_events" ("owner_id", "created_at");`,
    )
  },
}
