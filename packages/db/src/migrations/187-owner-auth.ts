import type { Migration } from './runner'

/**
 * 187, owner identity, pairing and hashed session tokens (lane L5, identity contract).
 *
 * Until now nothing in the product knew who sent a request. This adds: a hash column on
 * `user_sessions` so a session can be found by the token a client presents (the token is never
 * stored), one `owner_identity` row for the paired owner, the one-time `owner_pairings` secrets
 * (hash only), and the failure log behind the global pairing lockout. All device-local (see
 * sync.ts SKIP_TABLES). Nothing is adopted here: no owner row is created by the migration, so an
 * existing install has no owner until the person pairs, and existing rows keep whatever actor id
 * they have until the owner explicitly adopts one.
 *
 * Additive and idempotent.
 */
export const ownerAuthMigration: Migration = {
  id: 187,
  name: 'owner-auth',
  up(ctx) {
    ctx.addColumn('user_sessions', 'token_hash', 'TEXT')
    ctx.createIndex('user_sessions_token_hash_uq', 'user_sessions', ['token_hash'], {
      unique: true,
    })
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "owner_identity" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "singleton" INTEGER NOT NULL DEFAULT 1,
      "actor_id" TEXT NOT NULL,
      "owner_mode" TEXT NOT NULL,
      "pairing_id" TEXT NOT NULL,
      "created_at" TEXT NOT NULL
    );`)
    ctx.createIndex('owner_identity_singleton_uq', 'owner_identity', ['singleton'], {
      unique: true,
    })
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "owner_pairings" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "code_hash" TEXT NOT NULL,
      "created_at" TEXT NOT NULL,
      "expires_at" TEXT NOT NULL,
      "consumed_at" TEXT,
      "owner_mode" TEXT NOT NULL,
      "adopt_actor_id" TEXT,
      "issued_via" TEXT NOT NULL
    );`)
    ctx.createIndex('owner_pairings_code_hash_uq', 'owner_pairings', ['code_hash'], {
      unique: true,
    })
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "owner_pairing_failures" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "at" INTEGER NOT NULL
    );`)
    ctx.createIndex('owner_pairing_failures_at_idx', 'owner_pairing_failures', ['at'])
  },
}
