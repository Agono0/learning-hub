/**
 * 046, saved ambient scenes (bundle 5, AMB-001.2).
 *
 * One row per saved scene: the full scene document (core `Scene` schema v1,
 * 64 KB cap) as JSON plus id/name lifted for listing, and a soft-delete
 * tombstone so removals sync. Additive: existing databases get an empty
 * table, and fresh databases already have it from `schema.ts`.
 *
 * Numbering note: 040-042 are taken by in-flight bundles; the spec assigns
 * 046 to this table, so the gap 043-045 is left for them.
 */
import type { Migration } from './runner'

export const scenesMigration: Migration = {
  id: 45,
  name: 'scenes',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "scenes" (
      "id" TEXT PRIMARY KEY,
      "name" TEXT NOT NULL,
      "document" TEXT NOT NULL,
      "built_in" INTEGER NOT NULL DEFAULT 0,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL,
      "deleted_at" TEXT
    );`)
    ctx.createIndex('scenes_updated_idx', 'scenes', ['updated_at'])
  },
}
