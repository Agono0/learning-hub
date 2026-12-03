import type { Migration } from './runner'

/**
 * Slot 343 belongs to lane A13 (block 343 to 348). Attendance from real room joins and cancellations before the start (SOC-403, SOC-408).
 * Every step is idempotent. There is no price, fee, refund or score column.
 */
export const tutorAttendanceMigration: Migration = {
  id: 343,
  name: 'tutor-attendance',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS tutor_session_joins (session_id TEXT NOT NULL, side TEXT NOT NULL, joined_at INTEGER NOT NULL, PRIMARY KEY (session_id, side));
      CREATE TABLE IF NOT EXISTS tutor_session_cancellations (session_id TEXT PRIMARY KEY NOT NULL, side TEXT NOT NULL, kind TEXT NOT NULL, at INTEGER NOT NULL);
    `)
  },
}
