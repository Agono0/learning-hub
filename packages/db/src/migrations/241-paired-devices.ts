import type { Migration } from './runner'

/**
 * 241, paired devices (device discovery and pairing lane, spec 26).
 *
 * One row per other install this device has paired with. It records who the peer is (id, name, platform,
 * app version), the key fingerprint the user confirmed, and when it was paired, last seen and revoked. A
 * revoked row is kept so the same device cannot silently re-pair without the user seeing it again.
 *
 * Device-local on purpose: a pairing is a trust decision made on THIS device about one peer, so the table is
 * on the sync skip list and never merged in from another device's snapshot. A paired device is a sync peer
 * only. It carries no owner or session authority and nothing here is read by auth. Additive and idempotent.
 */
export const pairedDevicesMigration: Migration = {
  id: 241,
  name: 'paired-devices',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "paired_devices" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "device_id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "platform" TEXT NOT NULL,
      "app_version" TEXT NOT NULL,
      "fingerprint" TEXT NOT NULL,
      "paired_at" TEXT NOT NULL,
      "last_seen_at" TEXT,
      "revoked_at" TEXT
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "paired_devices_device_uq" ON "paired_devices" ("device_id");`,
    )
  },
}
