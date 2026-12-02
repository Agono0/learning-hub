/**
 * 501, the report path on a shared deck's channel (lane 11b, spec 10.108 RCE-001, RCE-002).
 *
 * One row per report, keyed by the upstream card's `sourceKey` so a report is about the publisher's
 * card and never about the subscriber's copy. `reporter_user_id` is stored so the platform can
 * rate-limit per subscriber per deck; the publisher's queue hashes it away. Additive and idempotent.
 */
import type { Migration } from './runner'

export const cardReportsMigration: Migration = {
  id: 501,
  name: 'card-reports',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS "card_reports" (
        "id" text PRIMARY KEY NOT NULL,
        "channel_id" text NOT NULL,
        "source_key" text NOT NULL,
        "reporter_user_id" text NOT NULL,
        "kind" text NOT NULL,
        "note" text,
        "state" text NOT NULL DEFAULT 'open',
        "created_at" text NOT NULL,
        "resolved_at" text
      )
    `)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "card_reports_channel_state_idx" ON "card_reports" ("channel_id", "state")`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "card_reports_source_idx" ON "card_reports" ("channel_id", "source_key")`,
    )
  },
}
