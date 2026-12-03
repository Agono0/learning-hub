import type { Migration } from './runner'

/**
 * 319, plan-change requests (spec 15.36, PLC-001 to PLC-003).
 *
 * A member who hits a plan limit asks the owner for a bigger plan. One OPEN ask per member per limit is
 * enforced by a partial unique index, so a double tap or a retry updates the same row. The decision row keeps
 * the price facts as shown at decision time. Additive and idempotent. On the sync skip list: it is a hosted
 * workspace record.
 */
export const planChangeRequestsMigration: Migration = {
  id: 319,
  name: 'plan-change-requests',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "plan_change_requests" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "workspace_id" TEXT NOT NULL,
      "member_id" TEXT NOT NULL,
      "limit_key" TEXT NOT NULL,
      "reason" TEXT NOT NULL,
      "plan_to" TEXT NOT NULL,
      "state" TEXT NOT NULL,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL,
      "expires_at" TEXT NOT NULL,
      "decided_by" TEXT,
      "decided_at" TEXT,
      "decision_note" TEXT,
      "decision_facts" TEXT
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "plan_change_requests_ws_idx" ON "plan_change_requests" ("workspace_id", "created_at");`,
    )
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "plan_change_requests_open_uq" ON "plan_change_requests" ("workspace_id", "member_id", "limit_key") WHERE "state" = 'open';`,
    )
  },
}
