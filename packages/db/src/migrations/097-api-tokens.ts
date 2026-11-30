/**
 * 097, personal API tokens (spec 11.10, PRM-125 and PRM-126).
 *
 * One additive table, `api_tokens`: the label a person sees, the capability list, the expiry, the
 * salt and the SHA-256 of the secret (never the secret itself), the revocation stamp, and the two
 * rotation columns plus `last_used_at`.
 *
 * Number from this lane's block (095 to 099). Fresh databases get the table from `schema.ts`.
 */
import type { Migration } from './runner'

export const apiTokensMigration: Migration = {
  id: 97,
  name: 'api-tokens',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "api_tokens" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL,
      "creator_id" TEXT NOT NULL,
      "label" TEXT NOT NULL,
      "salt" TEXT NOT NULL,
      "secret_hash" TEXT NOT NULL,
      "capabilities" TEXT NOT NULL,
      "created_at" TEXT NOT NULL,
      "expires_at" TEXT NOT NULL,
      "revoked_at" TEXT,
      "rotated_from" TEXT,
      "overlap_ends_at" TEXT,
      "last_used_at" TEXT
    );`)
    ctx.createIndex('api_tokens_ws_idx', 'api_tokens', ['workspace_id', 'created_at'])
    ctx.createIndex('api_tokens_creator_idx', 'api_tokens', ['creator_id'])
  },
}
