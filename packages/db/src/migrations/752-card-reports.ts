/**
 * 752, reporting a shared card's error to its publisher (lane 11b, spec 10.108 RCE-001).
 *
 * A report names the upstream card by `sourceKey` and a reason, and carries nothing of the
 * subscriber's own copy: their notes, edits and scheduling state are theirs. Reports group by card in
 * the publisher's queue, close themselves when the card updates, and dismiss silently.
 */
import type { Migration } from './runner'

export const cardReportsMigration: Migration = {
  id: 752,
  name: 'card-reports',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS "card_reports" (
        "id" INTEGER PRIMARY KEY AUTOINCREMENT,
        "channel_id" TEXT NOT NULL,
        "source_key" TEXT NOT NULL,
        "reporter" TEXT NOT NULL,
        "kind" TEXT NOT NULL,
        "note" TEXT,
        "state" TEXT NOT NULL DEFAULT 'open',
        "created_at" TEXT NOT NULL,
        "resolved_at" TEXT
      )
    `)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "card_reports_channel_idx" ON "card_reports" ("channel_id", "source_key")`,
    )
  },
}
