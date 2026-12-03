/**
 * 551, a deck's change log (spec 10.52 CHS-001).
 *
 * A per-deck, learner-facing history of what changed the deck's shape: imports, applied source
 * updates, moves, copies, resets, bulk edits, renames and scheduling settings. The projection is a
 * table rather than a view over the event bus, because rebuilding from the bus on every open is not
 * how the app reads its own screens.
 *
 * Append-only and cascade-deleted with the deck. `summary` holds the plain words the reader sees,
 * rendered in their locale at write time; `count` is the number of cards the change touched, and
 * `actor_id` is null in a solo learner's workspace. Additive, idempotent.
 */
import type { Migration } from './runner'

export const deckChangeLogMigration: Migration = {
  id: 551,
  name: 'deck-change-log',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "deck_change_log" (
      "id" integer PRIMARY KEY AUTOINCREMENT,
      "deck_id" integer NOT NULL REFERENCES "decks"("id") ON DELETE CASCADE,
      "kind" text NOT NULL,
      "summary" text NOT NULL,
      "count" integer NOT NULL DEFAULT 0,
      "actor_id" text,
      "created_at" text NOT NULL
    )`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "deck_change_log_deck_idx" ON "deck_change_log" ("deck_id", "created_at")`,
    )
  },
}
