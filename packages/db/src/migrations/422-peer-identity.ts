import type { Migration } from './runner'

/**
 * 422, this device's discovery identity (device discovery lane, spec 26-local-sync
 * DISC-003/DISC-007/DISC-008).
 *
 * One row per install. `device_id` is the opaque stable id hash advertised as `did`, never a serial
 * number or MAC address (DISC-008 rule 5); a name conflict renames the device by changing
 * `display_name` and `name_conflict_suffix` and leaves `device_id` alone (DISC-003 rule 7), so the
 * logical peer id survives every rename.
 *
 * Device-local on purpose: this is who THIS install says it is. Additive and idempotent; id 422 is
 * inside the block the integration lead reserved for this lane.
 */
export const peerIdentityMigration: Migration = {
  id: 422,
  name: 'peer-identity',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "peer_identity" (
      "id" TEXT PRIMARY KEY DEFAULT 'default',
      "device_id" TEXT NOT NULL,
      "display_name" TEXT NOT NULL,
      "name_conflict_suffix" INTEGER NOT NULL DEFAULT 0,
      "updated_at" TEXT NOT NULL
    );`)
  },
}
