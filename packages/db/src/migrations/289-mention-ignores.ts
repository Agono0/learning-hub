import type { Migration } from './runner'

/**
 * 289, mention ignores (lane A4, spec 05 KNW-311 rules 4 and 5).
 *
 * One row per ignored unlinked mention. `scope` is `match` (one text on one page, remembered by
 * source, target and the folded matched text) or `target` (every future match of that title on the
 * page). Rows follow the page projection they describe, so the table is on the sync skip list like
 * the pages it points at. Additive and idempotent.
 */
export const mentionIgnoresMigration: Migration = {
  id: 289,
  name: 'mention-ignores',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "mention_ignores" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "workspace_id" TEXT NOT NULL,
      "source_page_id" TEXT NOT NULL,
      "target_page_id" TEXT NOT NULL,
      "scope" TEXT NOT NULL,
      "match_text" TEXT NOT NULL DEFAULT '',
      "created_by" TEXT NOT NULL,
      "created_at" INTEGER NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "mention_ignores_uq" ON "mention_ignores" ("workspace_id", "source_page_id", "target_page_id", "scope", "match_text");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "mention_ignores_source_idx" ON "mention_ignores" ("workspace_id", "source_page_id");`,
    )
  },
}
