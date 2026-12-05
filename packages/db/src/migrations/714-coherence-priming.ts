import type { Migration } from './runner'

/**
 * 714, coherence priming sessions.
 *
 * `packages/core/src/coherence` already computes the HRV metrics of a resonance-breathing
 * session, and the studio hands them back through `onCompleteSession` — but no surface stored
 * them, so every completed session was thrown away. This table is where they land: one row per
 * completed session, append-only, with the protocol, the window and the derived metrics.
 *
 * Nothing existing changes shape, and the table is additive, so a database from before this
 * migration simply has no priming history.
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
        source TEXT NOT NULL,
        mean_ibi_ms REAL NOT NULL,
        heart_rate_bpm REAL NOT NULL,
        rmssd REAL NOT NULL,
        sdnn REAL NOT NULL,
        pnn50 REAL NOT NULL,
        coherence_ratio REAL NOT NULL,
        coherence_tier TEXT NOT NULL,
        autonomic_state TEXT NOT NULL,
        cognitive_readiness_score INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS coherence_priming_completed_idx
        ON coherence_priming_sessions (completed_at);
    `)
  },
}
