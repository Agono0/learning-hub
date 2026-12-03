/**
 * 530, a deck's weekly pattern of normal, lighter and rest days (lane 11b, spec 10.84 LWD-001).
 *
 * The pattern is one nullable JSON text column on the deck: seven marks, one per weekday. Null means
 * the default (every day normal), so existing decks behave exactly as before. Additive, idempotent.
 */
import type { Migration } from './runner'

export const deckWeeklyPatternMigration: Migration = {
  id: 530,
  name: 'deck-weekly-pattern',
  up(ctx) {
    ctx.addColumn('decks', 'weekly_pattern', 'TEXT')
  },
}
