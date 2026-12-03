/**
 * 517, share links (lane 11, spec 11 PRM-010/PRM-100).
 *
 * A link carries its own credential: 32 random bytes, stored only as a sha256, so a
 * database read cannot reconstruct a working address. `last_used_at` is sampled (the
 * route writes it at most every few minutes) so a busy link does not turn every read
 * into a write. Additive and idempotent.
 */
import type { Migration } from './runner'

export const shareLinksMigration: Migration = {
  id: 517,
  name: 'share-links',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "share_links" (
      "id" TEXT PRIMARY KEY,
      "page_id" TEXT NOT NULL,
      "token_hash" TEXT NOT NULL,
      "role" TEXT NOT NULL,
      "expires_at" INTEGER,
      "created_by" TEXT NOT NULL,
      "created_at" INTEGER NOT NULL,
      "revoked_at" INTEGER,
      "last_used_at" INTEGER
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "share_links_token_idx" ON "share_links" ("token_hash");`,
    )
    ctx.raw.exec(`CREATE INDEX IF NOT EXISTS "share_links_page_idx" ON "share_links" ("page_id");`)
  },
}
