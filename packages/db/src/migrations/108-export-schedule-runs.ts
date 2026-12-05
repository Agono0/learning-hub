/**
 * 108, export schedule run history (lane L7, spec 15.84 SCX-003 rule 4).
 *
 * One row per handled slot: ok with the bundle id, or failed with a reason CLASS (never a
 * message that could carry data). History outlives disabling the schedule and the bundles.
 * Additive, device-local, idempotent.
 */
import type { Migration } from './runner'

export const exportScheduleRunsMigration: Migration = {
  id: 108,
  name: 'export-schedule-runs',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "export_schedule_runs" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL,
      "slot_at" INTEGER NOT NULL,
      "ran_at" INTEGER NOT NULL,
      "status" TEXT NOT NULL,
      "attempts" INTEGER NOT NULL,
      "bundle_id" TEXT,
      "reason_class" TEXT
    );`)
    ctx.createIndex('export_schedule_runs_ws_idx', 'export_schedule_runs', [
      'workspace_id',
      'slot_at',
    ])
  },
}
