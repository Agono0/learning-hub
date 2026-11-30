/**
 * 081, subscribed calendar feeds (spec 13 CAL-006, PR L3 B).
 *
 * One row per feed. `url` is the full address and may hold a secret token, so
 * the table is device-local (sync.ts SKIP_TABLES) and every read path shows
 * `url_display`, the redacted form. Events are not stored here: they are
 * fetched, shown as a read-only layer and never copied into notes or tasks.
 * Additive. Soft deleted with `deleted_at`.
 */
import type { Migration } from './runner'

export const calendarFeedsMigration: Migration = {
  id: 81,
  name: 'calendar-feeds',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "calendar_feeds" (
      "id" TEXT PRIMARY KEY,
      "name" TEXT NOT NULL,
      "url" TEXT NOT NULL,
      "url_display" TEXT NOT NULL,
      "enabled" INTEGER NOT NULL DEFAULT 1,
      "last_ok_at" TEXT,
      "last_error" TEXT,
      "fail_count" INTEGER NOT NULL DEFAULT 0,
      "last_attempt_at" TEXT,
      "created_at" INTEGER NOT NULL,
      "deleted_at" INTEGER
    );`)
    ctx.createIndex('calendar_feeds_active_idx', 'calendar_feeds', ['deleted_at', 'enabled'])
  },
}
