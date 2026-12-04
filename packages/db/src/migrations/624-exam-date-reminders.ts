/**
 * 624, pending exam reminders (spec 24.13 ARE-158, 24.53 ARE-426; slice S9).
 *
 * The exam dates screen stores dates (608's neighbourhood) but nothing
 * scheduled the reminders the notifications spec names: the countdown
 * milestones and the same-day morning. Two tables:
 *
 * - `exam_date_reminder_settings`: the cadence a learner tuned per exam. No
 *   row means the default cadence, so dates that exist today need no
 *   backfill (ARE-426 rules 1 and 5).
 * - `exam_date_reminders`: the pending or settled reminder rows, keyed to
 *   the exam date. `exam_date_id` is a plain column, not a foreign key, the
 *   same shape as `exam_dates.profile_id`: a deleted date's rows are removed
 *   by the reconcile, and a settled row is history that never has to point
 *   at a live date.
 *
 * Additive and idempotent. The registry entry is made by the section
 * orchestra, not here.
 */
import type { Migration } from './runner'

export const examDateRemindersMigration: Migration = {
  id: 624,
  name: 'exam-date-reminders',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS exam_date_reminder_settings (
        exam_date_id INTEGER PRIMARY KEY NOT NULL,
        milestones TEXT NOT NULL,
        morning_of INTEGER NOT NULL DEFAULT 1,
        morning_time TEXT NOT NULL DEFAULT '08:00',
        updated_at TEXT NOT NULL
      );
    `)
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS exam_date_reminders (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        exam_date_id INTEGER NOT NULL,
        reminder_key TEXT NOT NULL,
        kind TEXT NOT NULL,
        days_before INTEGER NOT NULL,
        due_at TEXT NOT NULL,
        days_left INTEGER NOT NULL,
        exam_time TEXT,
        state TEXT NOT NULL DEFAULT 'pending',
        decision TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `)
    ctx.createIndex(
      'exam_date_reminders_key_idx',
      'exam_date_reminders',
      ['exam_date_id', 'reminder_key'],
      { unique: true },
    )
    ctx.createIndex('exam_date_reminders_state_due_idx', 'exam_date_reminders', [
      'state',
      'due_at',
    ])
  },
}
