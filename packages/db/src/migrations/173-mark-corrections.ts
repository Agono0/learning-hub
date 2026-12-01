import type { Migration } from './runner'

/**
 * Slot 173 (lane L9 block 166 to 185). Correcting a released mark (LMS-157): one row per correction
 * with the earlier value, the new value, the reason, the note and the actor. The earlier value keeps
 * its release time, so the history of a mark survives every correction.
 */
export const markCorrectionsMigration: Migration = {
  id: 173,
  name: 'mark-corrections',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS mark_corrections (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        submission_id INTEGER NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
        old_value REAL NOT NULL,
        new_value REAL NOT NULL,
        old_released_at INTEGER NOT NULL,
        reason TEXT NOT NULL,
        note TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS mark_corrections_submission_idx ON mark_corrections(submission_id, at);
    `)
  },
}
