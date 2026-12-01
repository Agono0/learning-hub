import type { Migration } from './runner'

/**
 * 400, inbound webhook endpoints (lane L7c, spec 14.6 WHK-007). Third id in the lane's reserved
 * block 397 to 402.
 *
 * `inbound_endpoints` holds one receiver per row: the owner-chosen label and scheme, the SHA-256
 * hash of the path token (the token itself is never stored), the sealed signature secret, and
 * the last call's time and status the owner sees in the list (rule 7). The token hash is unique,
 * so a lookup is one indexed read and a rotated token stops resolving at once (rule 10).
 *
 * `inbound_calls` is the idempotency ledger (rule 6): one row per (endpoint, idempotency key),
 * written in the same claim that records the event id, so a sender's retry returns the first
 * call's answer and emits nothing twice. A call without a key gets a fresh one per attempt and
 * is never deduped. Additive and idempotent.
 */
export const inboundEndpointsMigration: Migration = {
  id: 400,
  name: 'inbound-endpoints',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "inbound_endpoints" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "workspace_id" TEXT NOT NULL,
      "label" TEXT NOT NULL,
      "scheme" TEXT NOT NULL DEFAULT 'path',
      "path_token_hash" TEXT NOT NULL,
      "secret_enc" TEXT,
      "enabled" INTEGER NOT NULL DEFAULT 1,
      "last_called_at" INTEGER,
      "last_status" TEXT,
      "created_at" INTEGER NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "inbound_endpoints_token_idx" ON "inbound_endpoints" ("path_token_hash");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "inbound_endpoints_workspace_idx" ON "inbound_endpoints" ("workspace_id");`,
    )
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "inbound_calls" (
      "endpoint_id" TEXT NOT NULL REFERENCES "inbound_endpoints"("id"),
      "idem_key" TEXT NOT NULL,
      "event_id" TEXT NOT NULL,
      "called_at" INTEGER NOT NULL,
      "status" TEXT NOT NULL,
      PRIMARY KEY ("endpoint_id", "idem_key")
    );`)
  },
}
