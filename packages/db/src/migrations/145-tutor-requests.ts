import type { Migration } from './runner'

/**
 * Slot 145 belongs to lane L9 (block 142 to 149). Tutoring requests (SOC-1102, SOC-1103): a learner
 * asks one tutor or opens the ask to every candidate, the tutor accepts or declines with a reason
 * from the fixed list, and an unanswered ask expires rather than reading as a refusal. There is no
 * price, rating or score column.
 */
export const tutorRequestsMigration: Migration = {
  id: 145,
  name: 'tutor-requests',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS tutor_requests (id TEXT PRIMARY KEY NOT NULL, learner TEXT NOT NULL, tutor TEXT NOT NULL, course TEXT NOT NULL, topic TEXT, range_start INTEGER NOT NULL, range_end INTEGER NOT NULL, mode TEXT NOT NULL, state TEXT NOT NULL, decline_reason TEXT, created_at INTEGER NOT NULL, answered_at INTEGER);
    `)
    ctx.createIndex('tutor_requests_tutor_idx', 'tutor_requests', ['tutor', 'state', 'created_at'])
    ctx.createIndex('tutor_requests_learner_idx', 'tutor_requests', ['learner', 'created_at'])
  },
}
