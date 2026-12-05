/**
 * 531, the way back (first cut as 485; renumbered, 485 is below the registry tip) from a settings reset (lane 11b, spec 10.101 RSD-001.7).
 *
 * One row per reset: the deck's previous option values and the preset it pointed at, so the undo
 * restores the prior detached state rather than guessing. Rows are short-lived and delete with the
 * deck. Additive, guarded, idempotent.
 */
import type { Migration } from './runner'

export const deckSettingsUndosMigration: Migration = {
  id: 531,
  name: 'deck-settings-undos',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS "deck_settings_undos" (
        "id" INTEGER PRIMARY KEY AUTOINCREMENT,
        "deck_id" INTEGER NOT NULL REFERENCES "decks"("id") ON DELETE CASCADE,
        "previous" TEXT NOT NULL,
        "preset_id_before" INTEGER,
        "created_at" TEXT NOT NULL
      )
    `)
  },
}
