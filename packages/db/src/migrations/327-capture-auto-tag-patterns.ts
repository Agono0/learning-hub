import type { Migration } from './runner'

/**
 * 327, auto tag patterns (lane L6, spec 17 file 25, RLS-003).
 *
 * One pattern per row: a tag and the strings or numbers whose presence in a capture adds it.
 * `pattern_key` (`pat_<n>`) is the sync natural key (`pat:<patternKey>`, registered in sync.ts),
 * and deletes are tombstones (`deleted_at`) like `capture_rules`, so sync carries a deletion and
 * the partial unique index frees the key. Patterns are per user: the database is the user's own.
 * Additive and idempotent.
 */
export const captureAutoTagPatternsMigration: Migration = {
  id: 327,
  name: 'capture-auto-tag-patterns',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "capture_auto_tag_patterns" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "pattern_key" TEXT NOT NULL,
      "tag" TEXT NOT NULL,
      "matches_json" TEXT NOT NULL,
      "enabled" INTEGER NOT NULL DEFAULT 1,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL,
      "deleted_at" TEXT
    );`)
    // ensureSchema's index DDL ignores a partial index's WHERE clause, so drop a full index of
    // this name first; the partial one below then always wins (same as 230).
    ctx.raw.exec(`DROP INDEX IF EXISTS "capture_auto_tag_patterns_key_uq";`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "capture_auto_tag_patterns_key_uq" ON "capture_auto_tag_patterns" ("pattern_key") WHERE "deleted_at" IS NULL;`,
    )
  },
}
