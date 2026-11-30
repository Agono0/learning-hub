/**
 * 107, export schedules (lane L7, spec 15.84 SCX-001, SCX-003).
 *
 * One schedule per workspace (the primary key), with the zone stated. `armed_at` is when it
 * was last turned on: a run is only ever due after it, so re-enabling never catches up on a
 * backlog. `consecutive_failed_runs` and `paused_reason` carry the stop-loudly rule.
 * Additive, device-local, idempotent.
 */
import type { Migration } from './runner'

export const exportSchedulesMigration: Migration = {
  id: 107,
  name: 'export-schedules',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "export_schedules" (
      "workspace_id" TEXT PRIMARY KEY,
      "cadence" TEXT NOT NULL,
      "weekday" INTEGER,
      "day_of_month" INTEGER,
      "hour" INTEGER NOT NULL,
      "time_zone" TEXT NOT NULL,
      "enabled" INTEGER NOT NULL,
      "armed_at" INTEGER NOT NULL,
      "last_slot_at" INTEGER,
      "consecutive_failed_runs" INTEGER NOT NULL DEFAULT 0,
      "paused_reason" TEXT,
      "created_by" TEXT NOT NULL,
      "updated_at" INTEGER NOT NULL
    );`)
  },
}
