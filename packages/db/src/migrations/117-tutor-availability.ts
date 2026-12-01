import type { Migration } from './runner'

/**
 * Slot 117 belongs to lane L9 (block 112 to 117), the last one. Tutor availability and matching
 * (SOC-1101 to 1103): a profile with a time zone, a pause switch and the courses a person helps
 * with, their weekly windows, and the times a tutor declined a learner. No price, rating or rank
 * column exists, on purpose. Every step is idempotent.
 */
export const tutorAvailabilityMigration: Migration = {
  id: 117,
  name: 'tutor-availability',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS tutor_profiles (alias TEXT PRIMARY KEY NOT NULL, zone TEXT NOT NULL DEFAULT 'UTC', paused INTEGER NOT NULL DEFAULT 0, courses TEXT NOT NULL DEFAULT '[]', taught_before TEXT NOT NULL DEFAULT '[]', updated_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS tutor_windows (id TEXT PRIMARY KEY NOT NULL, alias TEXT NOT NULL REFERENCES tutor_profiles(alias) ON DELETE CASCADE, weekday INTEGER NOT NULL CHECK (weekday BETWEEN 0 AND 6), start_min INTEGER NOT NULL, end_min INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS tutor_declines (tutor TEXT NOT NULL, learner TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (tutor, learner));
    `)
    ctx.createIndex('tutor_windows_alias_idx', 'tutor_windows', ['alias'])
  },
}
