import type { Migration } from './runner'

/**
 * Slot 346 (lane A13, block 346 to 348). A tutor stopping and returning (SOC-1106): one row per
 * stop, holding the time, the number of open requests the stop declined and the time the tutor
 * came back. Nothing here stores content, a reason or a penalty. Every step is idempotent.
 */
export const tutorLifecycleMigration: Migration = {
  id: 346,
  name: 'tutor-lifecycle',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS tutor_stops (id TEXT PRIMARY KEY NOT NULL, tutor TEXT NOT NULL, stopped_at INTEGER NOT NULL, declined_count INTEGER NOT NULL DEFAULT 0, resumed_at INTEGER);
    `)
    ctx.createIndex('tutor_stops_tutor_idx', 'tutor_stops', ['tutor', 'stopped_at'])
  },
}
