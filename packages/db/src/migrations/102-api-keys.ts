/**
 * 102, workspace API keys (lane L7, spec 14.7 PAPI-002).
 *
 * `api_keys` stores a clear prefix (for lookup and display) and a SHA-256 hash of the
 * secret part. The key value itself is never stored. Additive, device-local, idempotent.
 */
import type { Migration } from './runner'

export const apiKeysMigration: Migration = {
  id: 102,
  name: 'api-keys',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "api_keys" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL,
      "principal_id" TEXT NOT NULL,
      "label" TEXT NOT NULL,
      "prefix" TEXT NOT NULL,
      "hash" TEXT NOT NULL,
      "scopes" TEXT NOT NULL,
      "expires_at" INTEGER,
      "last_used_at" INTEGER,
      "last_used_route" TEXT,
      "created_at" INTEGER NOT NULL,
      "revoked_at" INTEGER
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "api_keys_prefix_idx" ON "api_keys" ("prefix");`,
    )
    ctx.createIndex('api_keys_workspace_idx', 'api_keys', ['workspace_id', 'revoked_at'])
  },
}
