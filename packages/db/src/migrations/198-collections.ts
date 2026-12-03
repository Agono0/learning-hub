import type { Migration } from './runner'

/**
 * 198, manual collections (lane 7, spec 05 file 39, KNW-520/521/522; the
 * spec entries say "new migration, number assigned at implementation" and the
 * lane's allocation is 193-198).
 *
 * Three tables: `collections` (one named ordered list per owner),
 * `collection_items` (one row per note in a list, fractional `position` so a
 * drag reorder writes one row) and `collection_shares` (a view/edit role on
 * the LIST, which never grants access to the notes in it).
 *
 * Sync follows the lane's existing tables (197 onward): text ids are
 * device-safe, deletes are tombstones (`deleted_at`), `updated_at` is the
 * last-write-wins clock, and none of the three is on the device-local list. Natural keys,
 * each a PARTIAL unique index over live rows only so a tombstoned row's key
 * can be used again: collections on (workspace_id, owner_id, name_key) — the
 * case-folded name, so "Reading" and "reading" collide (rule 1); items on
 * (collection_id, note_id) — a note appears once per list (rule 5); shares on
 * (collection_id, principal_kind, principal_id). The drop-then-create-partial
 * pattern from migrations 229/230 guards each WHERE clause against
 * schema-ddl, which drops it. Additive and idempotent.
 */
export const collectionsMigration: Migration = {
  id: 198,
  name: 'collections',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "collections" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL,
      "owner_id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "name_key" TEXT NOT NULL,
      "icon" TEXT,
      "description" TEXT,
      "position" TEXT NOT NULL,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL,
      "deleted_at" TEXT
    );`)
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "collection_items" (
      "id" TEXT PRIMARY KEY,
      "collection_id" TEXT NOT NULL,
      "note_id" TEXT NOT NULL,
      "position" TEXT NOT NULL,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL,
      "deleted_at" TEXT
    );`)
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "collection_shares" (
      "id" TEXT PRIMARY KEY,
      "collection_id" TEXT NOT NULL,
      "principal_kind" TEXT NOT NULL,
      "principal_id" TEXT NOT NULL,
      "role" TEXT NOT NULL,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL,
      "deleted_at" TEXT
    );`)
    // ensureSchema's index DDL comes from the drizzle schema and ignores a
    // partial index's WHERE clause, so a full unique index of this name may
    // already exist on a database opened before this migration. Drop it
    // first; the partial index below then always wins (the migration 229/230
    // pattern).
    ctx.raw.exec(`DROP INDEX IF EXISTS "collections_natural_uq";`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "collections_natural_uq" ON "collections" ("workspace_id", "owner_id", "name_key") WHERE "deleted_at" IS NULL;`,
    )
    ctx.raw.exec(`DROP INDEX IF EXISTS "collection_items_natural_uq";`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "collection_items_natural_uq" ON "collection_items" ("collection_id", "note_id") WHERE "deleted_at" IS NULL;`,
    )
    ctx.raw.exec(`DROP INDEX IF EXISTS "collection_shares_natural_uq";`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "collection_shares_natural_uq" ON "collection_shares" ("collection_id", "principal_kind", "principal_id") WHERE "deleted_at" IS NULL;`,
    )
    ctx.createIndex('collection_items_note_idx', 'collection_items', ['note_id'])
    ctx.createIndex('collection_shares_collection_idx', 'collection_shares', ['collection_id'])
  },
}
