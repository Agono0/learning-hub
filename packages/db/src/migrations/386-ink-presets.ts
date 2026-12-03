import type { Migration } from './runner'

/**
 * 386, pen presets (lane L6d, spec 18 file 01 INK-002).
 *
 * One preset per row, keyed by `preset_key` (the core preset id, the sync natural key
 * `preset:<presetKey>`), so a preset renamed on one device merges with the same preset on another.
 * `color_slots` is a JSON array of `#rrggbb` in the user's order; `sort` orders the strip. Presets are
 * per user and sync across devices. Deletes are tombstones (`deleted_at`) with a partial unique index so a
 * deleted preset's key can be created again. Additive and idempotent.
 */
export const inkPresetsMigration: Migration = {
  id: 386,
  name: 'ink-presets',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "ink_presets" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "preset_key" TEXT NOT NULL,
      "user_id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "tool" TEXT NOT NULL DEFAULT 'pen',
      "pattern" TEXT NOT NULL DEFAULT 'solid',
      "width" REAL NOT NULL,
      "color_slots" TEXT NOT NULL,
      "pressure_enabled" INTEGER NOT NULL DEFAULT 0,
      "pressure_floor" REAL NOT NULL DEFAULT 0.4,
      "sort" INTEGER NOT NULL DEFAULT 0,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL,
      "deleted_at" TEXT
    );`)
    // ensureSchema builds index DDL from the drizzle schema and ignores a partial WHERE, so drop any
    // full unique index of this name first; the partial one below then always wins.
    ctx.raw.exec(`DROP INDEX IF EXISTS "ink_presets_key_uq";`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "ink_presets_key_uq" ON "ink_presets" ("user_id", "preset_key") WHERE "deleted_at" IS NULL;`,
    )
  },
}
