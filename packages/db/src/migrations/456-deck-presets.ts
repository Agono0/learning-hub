/**
 * 456, deck presets (lane 11b, spec 10.101 RSD-001 with DKC-002).
 *
 * A preset is a named set of deck options; a deck points at one instead of carrying a frozen copy,
 * so a deck that follows a preset follows later edits to it. One default preset is seeded from the
 * option defaults, because "reset to defaults" needs a record to point at. Additive, guarded,
 * idempotent.
 */
import type { Migration } from './runner'

export const deckPresetsMigration: Migration = {
  id: 456,
  name: 'deck-presets',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS "deck_presets" (
        "id" INTEGER PRIMARY KEY AUTOINCREMENT,
        "name" TEXT NOT NULL,
        "is_default" INTEGER NOT NULL DEFAULT 0,
        "max_reviews_per_day" INTEGER,
        "new_cards_ignore_review_cap" INTEGER NOT NULL DEFAULT 0,
        "max_interval_days" INTEGER,
        "new_card_order" TEXT NOT NULL DEFAULT 'added',
        "sibling_hold_days" INTEGER NOT NULL DEFAULT 1,
        "easy_weekdays" INTEGER NOT NULL DEFAULT 0,
        "created_at" TEXT NOT NULL,
        "updated_at" TEXT NOT NULL
      )
    `)
    // The late-lower-id registry test runs the whole registry against a database that never creates
    // decks, so the pointer is only added where the table exists.
    const deckTable = ctx.raw
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'decks'`)
      .get() as { name?: string } | undefined
    if (deckTable) {
      const deckCols = ctx.raw.prepare(`PRAGMA table_info("decks")`).all() as Array<{
        name: string
      }>
      if (!deckCols.some((column) => column.name === 'preset_id')) {
        ctx.raw.exec(`ALTER TABLE "decks" ADD COLUMN "preset_id" integer`)
      }
    }
    const seeded = ctx.raw.prepare(`SELECT COUNT(*) AS n FROM "deck_presets"`).get() as {
      n: number
    }
    if (seeded.n === 0) {
      const now = new Date().toISOString()
      ctx.raw
        .prepare(
          `INSERT INTO "deck_presets"
             ("name", "is_default", "max_reviews_per_day", "new_cards_ignore_review_cap",
              "max_interval_days", "new_card_order", "sibling_hold_days", "easy_weekdays",
              "created_at", "updated_at")
           VALUES (?, 1, NULL, 0, NULL, 'added', 1, 0, ?, ?)`,
        )
        .run('Default', now, now)
    }
  },
}
