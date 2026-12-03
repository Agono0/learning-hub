import type { Migration } from './runner'

/**
 * 197, bookmarks (lane 7, spec 04 file 02, PGS-051; the spec entry's
 * migration `058` was a placeholder, the lane's allocation is 193-198).
 *
 * One row per bookmark (`bookmarks`) and per named group
 * (`bookmark_groups`). Both tables sync (the integrator's ruling): text ids
 * are device-safe, deletes are tombstones (`deleted_at`), `updated_at` is the
 * last-write-wins clock, and neither table is SKIP-listed. Natural keys,
 * each a PARTIAL unique index over live rows only so a tombstoned row's key
 * can be used again: bookmarks on (workspace_id, user_id, kind, target),
 * groups on (workspace_id, user_id, name). The drop-then-create-partial
 * pattern from migrations 229/230 guards the WHERE clause against
 * schema-ddl, which drops it. Additive and idempotent.
 */
export const bookmarksMigration: Migration = {
  id: 197,
  name: 'bookmarks',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "bookmark_groups" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL,
      "user_id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "sort_key" TEXT NOT NULL,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL,
      "deleted_at" TEXT
    );`)
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "bookmarks" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL,
      "user_id" TEXT NOT NULL,
      "kind" TEXT NOT NULL,
      "target" TEXT NOT NULL,
      "title" TEXT NOT NULL,
      "group_id" TEXT,
      "sort_key" TEXT NOT NULL,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL,
      "deleted_at" TEXT
    );`)
    // ensureSchema's index DDL comes from the drizzle schema and ignores a
    // partial index's WHERE clause, so a full unique index of this name may
    // already exist on a database opened before this migration. Drop it
    // first; the partial index below then always wins (the migration 229/230
    // pattern).
    ctx.raw.exec(`DROP INDEX IF EXISTS "bookmark_groups_natural_uq";`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "bookmark_groups_natural_uq" ON "bookmark_groups" ("workspace_id", "user_id", "name") WHERE "deleted_at" IS NULL;`,
    )
    ctx.raw.exec(`DROP INDEX IF EXISTS "bookmarks_natural_uq";`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "bookmarks_natural_uq" ON "bookmarks" ("workspace_id", "user_id", "kind", "target") WHERE "deleted_at" IS NULL;`,
    )
    ctx.createIndex('bookmarks_group_idx', 'bookmarks', ['group_id'])
  },
}
