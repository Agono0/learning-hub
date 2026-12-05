import type { Migration } from './runner'

/**
 * 409, platform intake diagnostics log (spec 25, PLAT-538 rule 1, PLAT-545 rule 3, PLAT-550 rule 4).
 *
 * Reserved block 409 to 414 belongs to lane L8d. One row per link, share or import event the platform layer
 * turned away or set aside: a malformed link, a rejected share, a dropped flood. A row holds a kind, an
 * outcome and a short reason code. It never holds the link text, a file name or any content, so the log is
 * safe to show on the diagnostics page. Rows older than the cap are trimmed on write.
 *
 * Device-local: it says what happened on THIS device and is on the sync skip list. Additive and idempotent.
 */
export const platformIntakeLogMigration: Migration = {
  id: 409,
  name: 'platform-intake-log',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "platform_intake_log" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "at" TEXT NOT NULL,
      "kind" TEXT NOT NULL,
      "outcome" TEXT NOT NULL,
      "reason" TEXT NOT NULL,
      "platform" TEXT NOT NULL DEFAULT 'web',
      "count" INTEGER NOT NULL DEFAULT 1
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "platform_intake_log_at_idx" ON "platform_intake_log" ("at");`,
    )
  },
}
