import type { Migration } from './runner'

/**
 * Collaboration digest runs (spec 09 COL-039): one row per period a digest went
 * out, so the next run knows where the last one ended and nothing is sent twice.
 * Additive and idempotent.
 */
export const digestRunsMigration: Migration = {
  id: 526,
  name: 'digest-runs',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS digest_runs (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL,
        period_start INTEGER NOT NULL,
        period_end INTEGER NOT NULL,
        event_count INTEGER NOT NULL,
        sent_at INTEGER NOT NULL
      );
    `)
    ctx.createIndex('digest_runs_user_idx', 'digest_runs', ['user_id', 'period_end'])
  },
}
