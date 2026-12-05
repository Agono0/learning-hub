/**
 * 079, notification snoozes (spec 13 NTF-009, L3 follow-up).
 *
 * One row per snoozed item. The item is copied (channel, title, body, link) so
 * it can come back even if its source is gone. `redelivered_at` is set when the
 * item returned, so each snooze returns once. Cancelled snoozes are soft
 * deleted. Device-local (sync.ts SKIP_TABLES): a snooze fires on the device
 * that set it.
 */
import type { Migration } from './runner'

export const notificationSnoozesMigration: Migration = {
  id: 79,
  name: 'notification-snoozes',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "notification_snoozes" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "channel" TEXT NOT NULL,
      "title" TEXT NOT NULL,
      "body" TEXT NOT NULL DEFAULT '',
      "action_url" TEXT,
      "until" TEXT NOT NULL,
      "redelivered_at" TEXT,
      "created_at" TEXT NOT NULL,
      "cancelled_at" TEXT
    );`)
    ctx.createIndex('notification_snoozes_due_idx', 'notification_snoozes', [
      'redelivered_at',
      'cancelled_at',
      'until',
    ])
  },
}
