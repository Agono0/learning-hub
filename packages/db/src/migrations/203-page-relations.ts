import type { Migration } from './runner'

/**
 * 203, related pages (lane 7, spec 04 file 36, PGS-471 and PGS-473; the spec entries say "new
 * migration, number assigned at implementation" and the lead assigned 199 to 210, of which 199 and
 * 200 are taken by the exam migrations).
 *
 * Two small tables. `page_relations` holds a pinned relation between two pages: one row, symmetric
 * unless `one_way` is set, so a symmetric pin is never two rows that can drift apart (PGS-473 rule
 * 2). `related_hidden` remembers a relation one person hid, keyed by the person and the page pair
 * (PGS-471 rule 5). Both are workspace-scoped, hard-deleted (a removed pin leaves nothing behind)
 * and additive. No page text is stored in either.
 */
export const pageRelationsMigration: Migration = {
  id: 203,
  name: 'page-relations',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "page_relations" (
      "workspace_id" TEXT NOT NULL,
      "page_id" TEXT NOT NULL,
      "other_id" TEXT NOT NULL,
      "one_way" INTEGER NOT NULL DEFAULT 0,
      "created_by" TEXT NOT NULL,
      "created_at" INTEGER NOT NULL,
      PRIMARY KEY ("page_id", "other_id")
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "page_relations_other_idx" ON "page_relations" ("other_id");`,
    )
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "related_hidden" (
      "workspace_id" TEXT NOT NULL,
      "user_id" TEXT NOT NULL,
      "page_id" TEXT NOT NULL,
      "other_id" TEXT NOT NULL,
      "created_at" INTEGER NOT NULL,
      PRIMARY KEY ("user_id", "page_id", "other_id")
    );`)
  },
}
