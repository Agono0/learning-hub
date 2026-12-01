import type { Migration } from './runner'

/**
 * Slot 143 belongs to lane L9 (block 142 to 149). Tutoring session records (SOC-1104, SOC-1502):
 * when a session was, who was in it, two notes that are shown to the other side only when shared,
 * who confirmed, who marked it missed, and how it ended. There is no price, rating or score column.
 * Every step is idempotent.
 */
export const tutorSessionsMigration: Migration = {
  id: 143,
  name: 'tutor-sessions',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS tutor_sessions (id TEXT PRIMARY KEY NOT NULL, tutor TEXT NOT NULL, learner TEXT NOT NULL, course TEXT NOT NULL, topic TEXT, starts_at INTEGER NOT NULL, ends_at INTEGER NOT NULL, note_tutor TEXT, note_learner TEXT, shared_tutor INTEGER NOT NULL DEFAULT 0, shared_learner INTEGER NOT NULL DEFAULT 0, marked_missed_by TEXT, confirmed_by TEXT NOT NULL DEFAULT '[]', ended_by TEXT, ended_for_safeguarding INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
    `)
    ctx.createIndex('tutor_sessions_tutor_idx', 'tutor_sessions', ['tutor', 'starts_at'])
    ctx.createIndex('tutor_sessions_learner_idx', 'tutor_sessions', ['learner', 'starts_at'])
  },
}
