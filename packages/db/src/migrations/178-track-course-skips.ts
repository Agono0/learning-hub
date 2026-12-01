import type { Migration } from './runner'

/**
 * Slot 178 (lane L9 block 166 to 185). A learner's skip of a retired course inside a track
 * (LMS-178), one row per learner per course per track.
 */
export const trackCourseSkipsMigration: Migration = {
  id: 178,
  name: 'track-course-skips',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS track_course_skips (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        track_id INTEGER NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
        course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL,
        skipped_at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS track_course_skips_idx
        ON track_course_skips(track_id, course_id, user_id);
    `)
  },
}
