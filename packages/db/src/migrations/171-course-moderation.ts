import type { Migration } from './runner'

/**
 * Slot 171 (lane L9 block 166 to 185). Moderation and release (LMS-153, LMS-154): a first and a
 * second mark per submission with their comments, an adjudication when the two are more than a band
 * apart, and one release record per assessment with its mode, schedule and per-learner holds.
 */
export const courseModerationMigration: Migration = {
  id: 171,
  name: 'course-moderation',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS mark_reviews (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        submission_id INTEGER NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
        marker_id TEXT NOT NULL,
        kind TEXT NOT NULL DEFAULT 'first',
        value REAL NOT NULL,
        comments TEXT NOT NULL DEFAULT '',
        at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS mark_reviews_marker_idx ON mark_reviews(submission_id, kind);
      CREATE TABLE IF NOT EXISTS mark_adjudications (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        submission_id INTEGER NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
        adjudicator_id TEXT NOT NULL,
        value REAL NOT NULL,
        reason TEXT NOT NULL,
        at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS mark_adjudications_submission_idx ON mark_adjudications(submission_id);
      CREATE TABLE IF NOT EXISTS assessment_releases (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        assignment_id INTEGER NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
        mode TEXT NOT NULL DEFAULT 'manual',
        scheduled_at INTEGER,
        released_at INTEGER,
        zone TEXT NOT NULL DEFAULT 'UTC',
        held TEXT NOT NULL DEFAULT '[]',
        created_at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS assessment_releases_assignment_idx ON assessment_releases(assignment_id);
    `)
  },
}
