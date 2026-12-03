/**
 * 451, an optional daily review goal per deck (lane 11b, spec 10.110 DGT-001).
 *
 * The goal is the learner's own number, so it lives on the deck and nowhere else: it never travels
 * with a shared deck and no card row changes when it is set. Nullable, because a deck with no goal
 * shows no chrome. Additive and idempotent.
 */
import type { Migration } from './runner'

export const deckDailyGoalMigration: Migration = {
  id: 451,
  name: 'deck-daily-goal',
  up(ctx) {
    const table = ctx.raw
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'decks'`)
      .get() as { name?: string } | undefined
    if (!table) return
    const cols = ctx.raw.prepare(`PRAGMA table_info("decks")`).all() as Array<{ name: string }>
    if (!cols.some((column) => column.name === 'daily_goal')) {
      ctx.raw.exec(`ALTER TABLE "decks" ADD COLUMN "daily_goal" integer`)
    }
  },
}
