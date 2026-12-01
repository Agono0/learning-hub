/**
 * 490, the per-peer sync mode for local sync (spec 26-local-sync LSYN-026).
 *
 * Ids 421 to 426 are lane L26's block; 421 and 422 are the discovery tables in
 * the core slice, so this one takes 423. Additive: one column on trusted_peers,
 * defaulted to manual, which is the safe direction (nothing moves without the
 * user asking).
 *
 * The column is text rather than a CHECK constraint because SQLite cannot add a
 * constrained column in place; the values are validated on write and on read by
 * `normalizeSyncMode`, so a hand-edited or older row still resolves to manual
 * instead of making a peer sync on its own.
 */
import type { Migration } from './runner'

export const peerSyncModeMigration: Migration = {
  id: 490,
  name: 'peer-sync-mode',
  up(ctx) {
    const cols = ctx.raw.prepare(`PRAGMA table_info("trusted_peers")`).all() as Array<{
      name: string
    }>
    if (!cols.some((c) => c.name === 'sync_mode')) {
      ctx.raw.exec(`ALTER TABLE trusted_peers ADD COLUMN sync_mode TEXT NOT NULL DEFAULT 'manual';`)
    }
  },
}
