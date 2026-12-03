import type { Migration } from './runner'

/**
 * 393, collaboration seed marker (spec 09 COL-001, ADR 0005).
 *
 * One row per page whose existing blocks were turned into the first ops of its op log. The row is
 * written in the same transaction as those ops, so a page is seeded once or not at all. Device-local
 * on the sync skip list, like the op log it describes. Additive and idempotent.
 */
export const collabSeedsMigration: Migration = {
  id: 393,
  name: 'collab-seeds',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "collab_seeds" (
      "page_id" TEXT PRIMARY KEY,
      "seeded_at" INTEGER NOT NULL,
      "block_count" INTEGER NOT NULL,
      "op_count" INTEGER NOT NULL
    );`)
  },
}
