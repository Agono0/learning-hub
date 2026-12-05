/**
 * 219, the trusted-peers store for local sync pairing (spec 26-local-sync DISC-031/DISC-034).
 *
 * Id 219 was allocated to lane L4 by the integration lead. Additive; nothing else changes.
 *
 *   trusted_peers  one row per paired device: pair identity, display name, an opaque key
 *                  reference (never key material), a local-only alias, and pairing, last-sync
 *                  and revocation times. Device-local: the sync skip/strip and backup
 *                  device-local lists are extended by the integrator (lane L4 does not edit
 *                  shared lists).
 */
import type { Migration } from './runner'

export const trustedPeersMigration: Migration = {
  id: 219,
  name: 'trusted-peers',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "trusted_peers" (
      "pair_id" TEXT PRIMARY KEY,
      "device_id" TEXT NOT NULL,
      "display_name" TEXT NOT NULL,
      "key_ref" TEXT,
      "alias" TEXT,
      "paired_at" INTEGER NOT NULL,
      "last_sync_at" INTEGER,
      "revoked_at" INTEGER
    );`)
    ctx.raw.exec(
      'CREATE UNIQUE INDEX IF NOT EXISTS "trusted_peers_device_uq" ON "trusted_peers" ("device_id")',
    )
  },
}
