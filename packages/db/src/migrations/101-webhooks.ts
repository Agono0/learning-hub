/**
 * 101, outbound webhooks and the pull event stream (lane L7, spec 14.6).
 *
 *   install_secrets      a random per-install key that seals webhook secrets at rest.
 *   hub_events           every webhook-visible event, kept for the retention window so a
 *                        disabled endpoint can catch up through the pull API (WHK-004/005).
 *   webhook_endpoints    URL, sealed secret (and the previous one during rotation), events,
 *                        and the failure counters behind auto-disable.
 *   webhook_deliveries   one row per attempt: status, response code, duration, test flag.
 *
 * Additive and device-local. Idempotent.
 */
import type { Migration } from './runner'

export const webhooksMigration: Migration = {
  id: 101,
  name: 'webhooks',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "install_secrets" (
      "name" TEXT PRIMARY KEY,
      "value" TEXT NOT NULL,
      "created_at" INTEGER NOT NULL
    );`)
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "hub_events" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL,
      "type" TEXT NOT NULL,
      "data" TEXT NOT NULL,
      "created_at" INTEGER NOT NULL
    );`)
    ctx.createIndex('hub_events_workspace_idx', 'hub_events', ['workspace_id', 'created_at', 'id'])
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "webhook_endpoints" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL,
      "url" TEXT NOT NULL,
      "secret_enc" TEXT NOT NULL,
      "secret_prev_enc" TEXT,
      "secret_prev_expires_at" INTEGER,
      "events" TEXT NOT NULL,
      "enabled" INTEGER NOT NULL,
      "allow_loopback" INTEGER NOT NULL DEFAULT 0,
      "failure_count" INTEGER NOT NULL DEFAULT 0,
      "failing_since" INTEGER,
      "failure_threshold" INTEGER,
      "disabled_at" INTEGER,
      "disabled_reason" TEXT,
      "last_delivery_at" INTEGER,
      "last_failure_reason" TEXT,
      "created_at" INTEGER NOT NULL
    );`)
    ctx.createIndex('webhook_endpoints_workspace_idx', 'webhook_endpoints', ['workspace_id'])
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "webhook_deliveries" (
      "id" TEXT PRIMARY KEY,
      "endpoint_id" TEXT NOT NULL REFERENCES "webhook_endpoints"("id"),
      "event_id" TEXT NOT NULL,
      "delivery_key" TEXT NOT NULL,
      "attempt" INTEGER NOT NULL,
      "status" TEXT NOT NULL,
      "response_status" INTEGER,
      "duration_ms" INTEGER,
      "is_test" INTEGER NOT NULL DEFAULT 0,
      "next_attempt_at" INTEGER,
      "body" TEXT,
      "created_at" INTEGER NOT NULL
    );`)
    ctx.createIndex('webhook_deliveries_endpoint_idx', 'webhook_deliveries', [
      'endpoint_id',
      'created_at',
    ])
    ctx.createIndex('webhook_deliveries_retry_idx', 'webhook_deliveries', [
      'status',
      'next_attempt_at',
    ])
  },
}
