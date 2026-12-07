import type { Migration } from './runner'

/**
 * Finished paced-breathing sessions (the Coherence Priming write path). Number 755, the next free
 * number above main's 754, recorded in `docs/migrations/reserved.md`.
 *
 * The Coherence studio ran its pacer and stored nothing, so a priming session could not be read back
 * anywhere. This table is what it stores: the protocol, the plan, the time the pacer actually ran,
 * the cycles it counted, the taps the person entered and the surface it was started from. No
 * measurement of the body is here, because the studio reads no pulse signal.
 *
 * `CREATE TABLE IF NOT EXISTS` and `CREATE INDEX IF NOT EXISTS`, so a database built from `schema.ts`
 * already has both and this migration is a no-op on it. Additive: nothing is backfilled, because no
 * earlier row recorded a session.
 */
export const primingSessionsMigration: Migration = {
  id: 755,
  name: 'priming-sessions',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS priming_sessions (
        id TEXT PRIMARY KEY,
        protocol TEXT NOT NULL,
        started_at TEXT NOT NULL,
        ended_at TEXT NOT NULL,
        local_date TEXT NOT NULL,
        planned_seconds INTEGER NOT NULL,
        practiced_seconds INTEGER NOT NULL,
        completed_cycles INTEGER NOT NULL,
        taps INTEGER NOT NULL DEFAULT 0,
        source TEXT NOT NULL DEFAULT 'physiology',
        created_at TEXT NOT NULL
      );
    `)
    ctx.raw.exec(`
      CREATE INDEX IF NOT EXISTS priming_sessions_local_date_idx
        ON priming_sessions (local_date);
    `)
  },
}
