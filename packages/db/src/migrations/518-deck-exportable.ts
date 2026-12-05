/**
 * 518, a deck's export permission (lane 11b, spec 10.104 PRK-002 mirroring spec 38).
 *
 * One flag, default on: a deck that arrived from a channel which forbids re-export keeps that refusal
 * here, so the export API and the print view both read the same answer. Additive, guarded, idempotent.
 */
import type { Migration } from './runner'

export const deckExportableMigration: Migration = {
  id: 518,
  name: 'deck-exportable',
  up(ctx) {
    const table = ctx.raw
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'decks'`)
      .get() as { name?: string } | undefined
    if (!table) return
    const cols = ctx.raw.prepare(`PRAGMA table_info("decks")`).all() as Array<{ name: string }>
    if (!cols.some((column) => column.name === 'exportable')) {
      ctx.raw.exec(`ALTER TABLE "decks" ADD COLUMN "exportable" integer NOT NULL DEFAULT 1`)
    }
  },
}
