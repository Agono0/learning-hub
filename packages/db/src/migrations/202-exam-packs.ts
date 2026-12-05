import type { Migration } from './runner'

/**
 * 202, offline exam packs (lane L8, spec 24/07 ARE-086 to ARE-090).
 *
 * One table: `exam_packs` — a downloaded, self-contained copy of an assembled
 * exam on this device. The paper is stored sealed (answer key included, it is
 * the offline grader's input) and emptied after the pack syncs (ARE-088
 * rule 1). The pack records its profile version, so it always runs what was
 * downloaded (ARE-090 rule 1).
 *
 * Additive and idempotent. No existing table or column changes.
 */
export const examPacksMigration: Migration = {
  id: 202,
  name: 'exam-packs',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "exam_packs" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "profile_id" INTEGER NOT NULL REFERENCES "exam_profiles" ("id"),
      "profile_version" INTEGER NOT NULL,
      "seed" INTEGER NOT NULL,
      "paper" TEXT,
      "config_snapshot" TEXT NOT NULL,
      "downloaded_at" TEXT NOT NULL,
      "expires_at" TEXT NOT NULL,
      "state" TEXT NOT NULL DEFAULT 'downloaded',
      "size_bytes" INTEGER NOT NULL DEFAULT 0,
      "clock_skew_ms" INTEGER NOT NULL DEFAULT 0,
      "started_at" TEXT,
      "synced_at" TEXT
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "exam_packs_profile_idx" ON "exam_packs" ("profile_id");`,
    )
    ctx.raw.exec(`CREATE INDEX IF NOT EXISTS "exam_packs_state_idx" ON "exam_packs" ("state");`)
  },
}
