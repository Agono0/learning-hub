import type { Migration } from './runner'

/**
 * 206, calendar feed events (lane L3, spec 13 CAL-006).
 *
 * The stored snapshot of what each subscribed calendar feed last imported: one row per event,
 * keyed `feed:<feedId>:<uid>` so the planner layer id is stable across refreshes. A refresh
 * replaces every row for its feed inside one transaction, so the table is never half-imported
 * and a uid can never duplicate.
 *
 * No description column: feed details are never copied onto a shared page (CAL-021), and the
 * planner layer only needs a title and a time.
 *
 * Device-local derived data, not user content: it is rebuilt from the feed URL on any device, so
 * it does not sync and has no natural key. Additive and idempotent.
 */
export const calendarFeedEventsMigration: Migration = {
  id: 206,
  name: 'calendar-feed-events',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "calendar_feed_events" (
      "id" TEXT PRIMARY KEY,
      "feed_id" TEXT NOT NULL,
      "uid" TEXT NOT NULL,
      "title" TEXT NOT NULL,
      "start" TEXT NOT NULL,
      "end" TEXT,
      "all_day" INTEGER NOT NULL DEFAULT 0,
      "cancelled" INTEGER NOT NULL DEFAULT 0,
      "updated_at" TEXT NOT NULL
    );`)
    ctx.createIndex('calendar_feed_events_range_idx', 'calendar_feed_events', ['feed_id', 'start'])
  },
}
