import type { Migration } from './runner'

/**
 * 421, discovered peers (device discovery lane, spec 26-local-sync DISC-001/DISC-005).
 *
 * One row per service instance seen on the local network: instance name, service type, transport,
 * the resolved host and port, the TXT record as JSON, first and last seen (epoch ms) and a state of
 * found | resolved | lost. A row is a candidate and nothing more: it never proves identity and never
 * authorizes a session (DISC-073 rule 3, DISC-001 rule 5).
 *
 * Device-local on purpose: what one device can see on its own network says nothing about another
 * device's network, so the table belongs on the sync skip list and out of backups. Additive and
 * idempotent; id 421 is inside the block the integration lead reserved for this lane.
 */
export const discoveredPeersMigration: Migration = {
  id: 421,
  name: 'discovered-peers',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "discovered_peers" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "instance_name" TEXT NOT NULL,
      "service_type" TEXT NOT NULL,
      "transport" TEXT NOT NULL,
      "host" TEXT,
      "port" INTEGER,
      "txt" TEXT NOT NULL DEFAULT '{}',
      "first_seen" INTEGER NOT NULL,
      "last_seen" INTEGER NOT NULL,
      "state" TEXT NOT NULL DEFAULT 'found'
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "discovered_peers_instance_uq" ON "discovered_peers" ("service_type", "instance_name");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "discovered_peers_last_seen_idx" ON "discovered_peers" ("last_seen");`,
    )
  },
}
