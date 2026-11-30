/**
 * 054, habit plans and entries (bundle 5 slice 5m, spec 08 file 04).
 *
 * Two additive tables. The existing `habits` and `habit_logs` tables are
 * left exactly as they are:
 *  - `habit_plans` holds the new per-habit settings (schedule, target,
 *    pause range, reminder time, stack parent, week start, late night
 *    option). One row per habit, created on first save; a habit without
 *    a row reads as a daily habit with the defaults.
 *  - `habit_entries` holds check-ins with a state (done, repaired,
 *    skipped) and the local date string stored with the entry (never a
 *    UTC instant), unique per habit and day. Old `habit_logs` rows are
 *    merged in when reading, so nothing is migrated or lost.
 *
 * Numbering note: 054 follows 053 (#259) with no gap; bundle 9 renumbers after
 * this if it merges later.
 */
import type { Migration } from './runner'

export const habitPlansMigration: Migration = {
  id: 54,
  name: 'habit-plans',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "habit_plans" (
      "habit_id" INTEGER PRIMARY KEY REFERENCES "habits"("id"),
      "schedule" TEXT NOT NULL DEFAULT '{"type":"daily"}',
      "target" TEXT,
      "paused_from" TEXT,
      "paused_to" TEXT,
      "reminder_minutes" INTEGER,
      "stack_after" TEXT,
      "week_start" INTEGER NOT NULL DEFAULT 1,
      "late_night" INTEGER NOT NULL DEFAULT 0,
      "created_on" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL
    )`)
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "habit_entries" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "habit_id" INTEGER NOT NULL REFERENCES "habits"("id"),
      "local_date" TEXT NOT NULL,
      "state" TEXT NOT NULL DEFAULT 'done',
      "value" REAL,
      "source" TEXT NOT NULL DEFAULT 'app',
      "created_at" TEXT NOT NULL
    )`)
    ctx.createIndex('habit_entries_day_idx', 'habit_entries', ['habit_id', 'local_date'], {
      unique: true,
    })
  },
}
