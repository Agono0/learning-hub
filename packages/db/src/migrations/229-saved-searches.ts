import type { Migration } from './runner'

/**
 * 229, saved searches (lane L6, spec 17 file 22, QRY-001 rule 6: saved searches sync; the spec's
 * migration `070` was a placeholder, the integrator's L6 allocation is 229-234).
 *
 * One row per saved search, keyed by the lowercased name so the same search merges across devices
 * (sync.ts `computeRecordNaturalKey` case `saved_searches` -> `name:<lowercase>`, added by the
 * integrator with the rest of the shared registration). Only the typed query string is stored,
 * never results, so deleting a row deletes no captures. Deletes are tombstones (`deleted_at`) so the
sync engine can carry the deletion to other devices, and `updated_at` stays the last-write-wins
clock (the merge ruling for this table: synced, natural key on the name, never SKIP-listed).
Additive and idempotent.
 */
export const savedSearchesMigration: Migration = {
  id: 229,
  name: 'saved-searches',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "saved_searches" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "name" TEXT NOT NULL,
      "name_key" TEXT NOT NULL,
      "query" TEXT NOT NULL,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL,
      "deleted_at" TEXT
    );`)
    ctx.raw.exec(
      // ensureSchema's index DDL comes from the drizzle schema and ignores a partial index's
      // WHERE clause, so a full unique index of this name may already exist on a database opened
      // before this migration. Drop it first; the partial index below then always wins.
      `DROP INDEX IF EXISTS "saved_searches_name_key_uq";`,
    )
    ctx.raw.exec(
      // Partial: only live rows hold the name, so a tombstoned search's name can be saved again.
      `CREATE UNIQUE INDEX IF NOT EXISTS "saved_searches_name_key_uq" ON "saved_searches" ("name_key") WHERE "deleted_at" IS NULL;`,
    )
  },
}
