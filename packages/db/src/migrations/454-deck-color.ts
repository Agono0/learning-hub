/**
 * 454, a deck's colour mark (lane 11b, spec 10.100 DCL-001).
 *
 * One palette id or null for none. A marker, never information: nothing about study state is shown by
 * colour, and the counts stay text. Additive, guarded, idempotent.
 */
import type { Migration } from './runner'

export const deckColorMigration: Migration = {
  id: 454,
  name: 'deck-color',
  up(ctx) {
    const table = ctx.raw
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'decks'`)
      .get() as { name?: string } | undefined
    if (!table) return
    const cols = ctx.raw.prepare(`PRAGMA table_info("decks")`).all() as Array<{ name: string }>
    if (!cols.some((column) => column.name === 'color')) {
      ctx.raw.exec(`ALTER TABLE "decks" ADD COLUMN "color" text`)
    }
  },
}
