import type { Migration } from './runner'

/**
 * Digest deliveries (spec 09 COL-039 rule 5): one row per collaboration event a
 * digest carried, so nothing repeats in the next one. Additive and idempotent.
 */
export const digestDeliveriesMigration: Migration = {
  id: 529,
  name: 'digest-deliveries',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS digest_deliveries (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL,
        event_key TEXT NOT NULL,
        run_id TEXT NOT NULL,
        delivered_at INTEGER NOT NULL
      );
    `)
    ctx.createIndex('digest_deliveries_user_idx', 'digest_deliveries', ['user_id', 'event_key'])
  },
}
