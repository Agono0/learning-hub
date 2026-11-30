/**
 * 104, date watcher fires (lane L7, spec 14.116 ADT-001).
 *
 * One row per (rule, response, date) that has fired. The primary key IS the once-only
 * guarantee: a rescan, a restart or two overlapping ticks cannot fire the same response for
 * the same date twice, and an edited date is a new key so it re-arms forward only.
 * Additive, device-local, idempotent.
 */
import type { Migration } from './runner'

export const automationDateFiresMigration: Migration = {
  id: 104,
  name: 'automation-date-fires',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "automation_date_fires" (
      "rule_id" TEXT NOT NULL,
      "response_id" TEXT NOT NULL,
      "day" TEXT NOT NULL,
      "fired_at" INTEGER NOT NULL,
      PRIMARY KEY ("rule_id", "response_id", "day")
    );`)
  },
}
