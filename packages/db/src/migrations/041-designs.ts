/**
 * 041, user-created design systems (bundle 4, token and theme half).
 *
 * Additive: an existing database gets an empty table, and a fresh database
 * already has it from `schema.ts` (runtime DDL is generated from the schema, so
 * the two cannot drift). The unique index on `design_id` is what makes the
 * repository's "one row per document id" guarantee hold under a double tap.
 */
import type { Migration } from './runner'

export const designsMigration: Migration = {
  id: 41,
  name: 'designs',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "designs" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "design_id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "author" TEXT NOT NULL DEFAULT '',
      "license" TEXT NOT NULL DEFAULT 'all-rights',
      "doc" TEXT NOT NULL,
      "is_active" INTEGER NOT NULL DEFAULT 0,
      "archived_at" TEXT,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL
    );`)
    ctx.createIndex('designs_design_id_idx', 'designs', ['design_id'], { unique: true })
    ctx.createIndex('designs_updated_idx', 'designs', ['updated_at'])
  },
}
