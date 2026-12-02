/**
 * 429, pausing a deck until a date (lane 11b, spec 10.35 CFD-001).
 *
 * A pause is a deck-level state with a stated end date, not a mass edit: the column holds the day the
 * deck comes back and no card row is touched. Additive, device-local, idempotent.
 */
import type { Migration } from './runner'

export const deckPauseMigration: Migration = {
  id: 429,
  name: 'deck-pause',
  up(ctx) {
    ctx.addColumn('decks', 'paused_until', 'TEXT')
  },
}
