import type { Migration } from './runner'

/**
 * 511, annotation change log (spec 18.51 VRS-001, lane L6).
 *
 * One line per highlight event: created, note edited, deleted, restored. A note edit keeps the
 * note text before and after (cut to 2000 characters); the other events keep only a size. Capped
 * at 50 lines per annotation and 5 MB per source in code. Device-local (sync.ts SKIP_TABLES): a
 * remote device's history means nothing here, and a note's old text must not travel to a device
 * that opted out of notes. Additive and idempotent.
 */
export const annotationLogMigration: Migration = {
  id: 511,
  name: 'annotation-log',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "annotation_log" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "annotation_id" INTEGER NOT NULL,
      "source_id" INTEGER NOT NULL,
      "at" TEXT NOT NULL,
      "field" TEXT NOT NULL,
      "before" TEXT,
      "after" TEXT,
      "size" INTEGER NOT NULL DEFAULT 0
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "annotation_log_annotation_idx" ON "annotation_log" ("annotation_id", "id");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "annotation_log_source_idx" ON "annotation_log" ("source_id", "id");`,
    )
  },
}
