/**
 * 045, focus session records (bundle 5, AMB-900).
 *
 * One row per recorded focus session with the fixed, privacy-safe field
 * set (rule 5: no window titles, app names, paths or keystrokes - there is
 * no column for them). Durations in seconds (AMB-907 rule 5: rounding is
 * display-only). `local_date` freezes the session's local calendar date so
 * time zone changes never move history (AMB-902 rule 6). `corrected_at`
 * marks edits outside the 7-day window (AMB-900 rule 4). No deletes of
 * linked rows cascade: a deleted task clears the link, the session keeps
 * its label copy (rule 7).
 *
 * Numbering note: provisional 046, assigned contiguously by merge order
 * (the spec calls this table 043; scenes took 045, bro's pages hold 044);
 * renumber if the merge order changes. Additive: existing databases get an empty table, fresh databases
 * have it from schema.ts.
 */
import type { Migration } from './runner'

export const focusSessionsMigration: Migration = {
  id: 46,
  name: 'focus-sessions',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "focus_session_records" (
      "id" TEXT PRIMARY KEY,
      "started_at" TEXT NOT NULL,
      "ended_at" TEXT NOT NULL,
      "local_date" TEXT NOT NULL,
      "planned_minutes" INTEGER NOT NULL,
      "focused_seconds" INTEGER NOT NULL,
      "breaks" INTEGER NOT NULL DEFAULT 0,
      "task_id" TEXT,
      "task_label" TEXT,
      "course_id" TEXT,
      "rating" INTEGER,
      "room_id" TEXT,
      "note_id" TEXT,
      "corrected_at" TEXT,
      "deleted_at" TEXT,
      "created_at" TEXT NOT NULL
    );`)
    ctx.createIndex('focus_session_records_local_date_idx', 'focus_session_records', ['local_date'])
    ctx.createIndex('focus_session_records_task_idx', 'focus_session_records', ['task_id'])
  },
}
