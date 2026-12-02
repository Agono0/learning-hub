import type { Migration } from './runner'

/**
 * Slot 216 (lane L9 reserved block 211 to 216, the last one). Bulk re-certification runs
 * (LMS-137): one row per run with who started it, where it stands, the counts so far and the
 * place it reached, so a run can be stopped part way and a later call carries on from there.
 * Additive and idempotent.
 */
export const recertificationRunsMigration: Migration = {
  id: 216,
  name: 'recertification-runs',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS recertification_runs (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
        started_by TEXT NOT NULL,
        started_at INTEGER NOT NULL,
        finished_at INTEGER,
        counts_json TEXT NOT NULL,
        state TEXT NOT NULL DEFAULT 'running',
        cursor_certificate_id INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS recertification_runs_state_idx
        ON recertification_runs (state, started_at);
    `)
  },
}
