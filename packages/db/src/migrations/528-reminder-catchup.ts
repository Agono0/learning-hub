/**
 * 528, reminder catch-up acknowledgements (spec 13 RMD-005).
 *
 * One row per reminder a person dismissed from the catch-up surface, keyed by
 * the reminder's stable key and the moment it was due, so the same reminder
 * fires again on its next due date but never comes back for the one already
 * dismissed. Device-local (sync.ts SKIP_TABLES): a dismiss is a read marker on
 * the device that showed the group, and replaying it on another device would
 * hide a reminder that device never showed.
 *
 * There is no `schema.ts` entry while #577 is open; the table is created here
 * and read through raw SQL in `repos/reminder-catchup.ts`. A fresh database gets
 * it from this migration like every other one, because migrations run after the
 * schema DDL.
 */
import type { Migration } from './runner'

export const reminderCatchupAcksMigration: Migration = {
  id: 528,
  name: 'reminder-catchup-acks',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "reminder_catchup_acks" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "reminder_key" TEXT NOT NULL,
      "due_at" TEXT NOT NULL,
      "acknowledged_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "reminder_catchup_acks_key_idx"
         ON "reminder_catchup_acks" ("reminder_key", "due_at");`,
    )
    ctx.createIndex('reminder_catchup_acks_ack_idx', 'reminder_catchup_acks', ['acknowledged_at'])
  },
}
