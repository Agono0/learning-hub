import type { Migration } from './runner'

/**
 * 094, deck options (lane L6, spec folder 10 files 90, 91, 95, 96, 113).
 *
 * Six additive columns on `decks`: the daily review cap, whether new cards pass a spent cap,
 * the maximum interval, new card order, the sibling hold in days and the easy weekday set.
 * Defaults change no one's schedule: caps are null (off), order is `added`, the hold is one day
 * (spec default, and it only affects notes with more than one new card), easy days are empty.
 * `decks` already syncs, so the options travel with the deck. Idempotent. The defaulted columns stay nullable on purpose: a backup merge inserts older deck rows with explicit nulls, and readers treat null as the default.
 */
export const deckOptionsMigration: Migration = {
  id: 94,
  name: 'deck-options',
  up(ctx) {
    ctx.addColumn('decks', 'max_reviews_per_day', 'INTEGER')
    ctx.addColumn('decks', 'new_cards_ignore_review_cap', 'INTEGER DEFAULT 0')
    ctx.addColumn('decks', 'max_interval_days', 'INTEGER')
    ctx.addColumn('decks', 'new_card_order', "TEXT DEFAULT 'added'")
    ctx.addColumn('decks', 'sibling_hold_days', 'INTEGER DEFAULT 1')
    ctx.addColumn('decks', 'easy_weekdays', 'INTEGER DEFAULT 0')
  },
}
