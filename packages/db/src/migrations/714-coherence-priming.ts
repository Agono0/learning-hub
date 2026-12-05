import type { Migration } from './runner'

/**
 * 714, coherence priming sessions.
 *
 * A paced-breathing session used to be computed and thrown away: the studio handed its result to
 * `onCompleteSession`, which every caller left empty. This table is where a finished session is
 * remembered — the protocol, the window, the duration and the surface that ran it.
 *
 * It deliberately holds no HRV figures. The studio's interval stream is generated from the breath
 * phase, so those numbers describe the pacing rather than the heart; storing them would turn an
 * estimate into a measurement the moment a later surface read the row.
 *
 * Additive: a database from before this migration simply has no priming history.
 */
export const coherencePrimingMigration: Migration = {
  id: 714,
  name: 'coherence-priming-sessions',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS coherence_priming_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        protocol TEXT NOT NULL,
        started_at TEXT NOT NULL,
        completed_at TEXT NOT NULL,
        duration_seconds INTEGER NOT NULL,
        source TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS coherence_priming_completed_idx
        ON coherence_priming_sessions (completed_at);
    `)
  },
}
