import type { Migration } from './runner'

/**
 * 804, the planner's day documents belong to a seat (#8197). Number allocated in
 * `docs/migrations/reserved.md`.
 *
 * `planner_day_store` was keyed on `key` alone - `key` was the table's primary key - so the whole
 * install held at most three rows, one per document name, and every workspace and every seat read
 * and wrote the same ones. A write in a second workspace replaced the first's energy fit or night
 * guard, and the `workspace_id` column 769 gave the table was written by nothing: a reader checking
 * the schema saw the column and assumed the scoping was there, and a query filtering on it returned
 * nothing because no row had it set.
 *
 * The key becomes `(workspace_id, learner_id, key)`, with `learner_id` NULL for the install's own
 * seat - the shape `card_learner_state` uses for a member's schedule, carried on the row here because
 * there is no parent row to hang it from. SQLite cannot alter a primary key, so the table is rebuilt -
 * create, copy, drop, rename - inside the runner's transaction, the way 785 rebuilt `reading_prefs`.
 *
 * Two partial indexes and not one key over all three columns, because SQLite treats every NULL as
 * distinct: an index over `(workspace_id, learner_id, key)` would not constrain two rows whose
 * learner is NULL, so the install's own document would silently lose its one-row-per-key rule. Each
 * shape therefore gets its own index, the rule 780, 782, 783 and 787 follow.
 *
 * No data moves and nothing is lost: every existing row is already the install's own document - a
 * NULL workspace, and a NULL learner after the copy - so it keeps its key, its value and its meaning,
 * and it is what a member who has never written a document of their own reads. That fallback is the
 * point of keeping them: a blank panel where the owner has a value is a regression, not a default.
 *
 * Idempotent by shape rather than by a marker: the rebuild runs only while the table still has no
 * `learner_id` column, so a second run, and a fresh database that already has the new key, do nothing.
 */
const MIGRATION = 'planner-day-store-learner'

/** The table this step produces, matching `schema/57-offline-exam-packs-...ts`. */
const TABLE_DDL = `(
  "id" INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
  "workspace_id" TEXT,
  "learner_id" TEXT,
  "key" TEXT NOT NULL,
  "value" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL
)`

export const plannerDayStoreLearnerMigration: Migration = {
  id: 804,
  name: MIGRATION,
  up(ctx) {
    if (!ctx.hasTable('planner_day_store')) return
    const columns = ctx.raw.prepare('PRAGMA table_info("planner_day_store")').all() as {
      name: string
    }[]
    if (columns.some((column) => column.name === 'learner_id')) return
    // 769 gave the table a nullable `workspace_id`; 525 created it without one, so an install that
    // stopped migrating before 769 still has to copy.
    const workspace = columns.some((column) => column.name === 'workspace_id')
      ? '"workspace_id"'
      : 'NULL'
    ctx.raw.exec(`CREATE TABLE "planner_day_store_new" ${TABLE_DDL}`)
    ctx.raw.exec(
      `INSERT INTO "planner_day_store_new" ("workspace_id", "learner_id", "key", "value", "updated_at")
       SELECT ${workspace}, NULL, "key", "value", "updated_at" FROM "planner_day_store"`,
    )
    ctx.raw.exec('DROP TABLE "planner_day_store"')
    ctx.raw.exec('ALTER TABLE "planner_day_store_new" RENAME TO "planner_day_store"')
    ctx.raw.exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS planner_day_store_own_uq ON "planner_day_store" ("key") WHERE "workspace_id" IS NULL AND "learner_id" IS NULL',
    )
    ctx.raw.exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS planner_day_store_learner_uq ON "planner_day_store" ("workspace_id", "learner_id", "key") WHERE "learner_id" IS NOT NULL',
    )
  },
}
