import type { Migration } from './runner'

/**
 * 295, widget presets (spec 06.06 DSG-506).
 *
 * One additive table for the configurations a learner saves and re-adds ("Due cards, this deck").
 * Synced by `preset_id` (sync.ts natural key) so a preset follows the learner between devices;
 * archived rows stay, so a merge cannot resurrect a preset that was removed on purpose. Idempotent.
 */
export const widgetPresetsMigration: Migration = {
  id: 295,
  name: 'widget-presets',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "widget_presets" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "preset_id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "widget" TEXT NOT NULL,
      "config" TEXT NOT NULL,
      "position" INTEGER NOT NULL DEFAULT 0,
      "archived_at" TEXT,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "widget_presets_preset_id_uq" ON "widget_presets" ("preset_id");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "widget_presets_widget_idx" ON "widget_presets" ("widget", "position");`,
    )
  },
}
