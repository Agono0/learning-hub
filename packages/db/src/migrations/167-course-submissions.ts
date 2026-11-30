import type { Migration } from './runner'

/**
 * Slot 167 (lane L9 block 166 to 185). A submission (LMS-091, LMS-092): the work a learner handed
 * in, the exact bytes' checksum, the time it arrived, its late mark and the short reference the
 * learner can quote. The reference is stored on the row and carries no ids, so it cannot be used to
 * guess another receipt.
 */
export const courseSubmissionsMigration: Migration = {
  id: 167,
  name: 'course-submissions',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS submissions (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        assignment_id INTEGER NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL,
        kind TEXT NOT NULL DEFAULT 'text',
        text TEXT,
        files TEXT NOT NULL DEFAULT '[]',
        checksum TEXT NOT NULL,
        reference TEXT NOT NULL,
        submitted_at INTEGER NOT NULL,
        late INTEGER NOT NULL DEFAULT 0,
        deleted_at INTEGER
      );
      CREATE UNIQUE INDEX IF NOT EXISTS submissions_reference_idx ON submissions(reference);
      CREATE INDEX IF NOT EXISTS submissions_assignment_user_idx ON submissions(assignment_id, user_id);
    `)
  },
}
