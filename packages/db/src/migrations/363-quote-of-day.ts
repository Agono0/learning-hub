import type { Migration } from './runner'

/**
 * 363, stored quote of the day (lane A16, spec 34, QTS-505). One small device-local table: the
 * quote id picked for a day key. `getDailyQuote` reads it first, so the day's quote no longer
 * changes when a quote is added, deleted or synced. Listed in sync.ts SKIP_TABLES and the outbound
 * strip list in cloud-sync.ts, like the other presentation state. Nothing existing is modified and
 * the step is idempotent.
 */
export const quoteOfDayMigration: Migration = {
  id: 363,
  name: 'quote-of-day',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "quote_of_day" (
      "day_key" TEXT PRIMARY KEY NOT NULL,
      "quote_id" INTEGER NOT NULL,
      "created_at" INTEGER NOT NULL
    );`)
  },
}
