import type { Migration } from './runner'

/**
 * Slot 345 belongs to lane A13 (block 343 to 348). A tutor's weekly cap on accepted sessions (SOC-402).
 * Every step is idempotent. There is no price, fee, refund or score column.
 */
export const tutorWeeklyCapsMigration: Migration = {
  id: 345,
  name: 'tutor-weekly-caps',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS tutor_weekly_caps (tutor TEXT PRIMARY KEY NOT NULL, cap INTEGER NOT NULL, updated_at INTEGER NOT NULL);
    `)
  },
}
