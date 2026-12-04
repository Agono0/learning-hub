import type { Migration } from './runner'

/**
 * 701, the text layer of a page (section 5 slice S5-RV5w, spec 18/15 TLR-003).
 *
 * A page's text is stored with its word boxes, one row per revision, so a re-run keeps the layer a
 * highlight was anchored in (TLR-003 rule 7) and a rotation or a crop never rewrites a box
 * (rule 2). `kind` says whether the text came from the file or from recognition, and every surface
 * that shows the text reads it from there (rule 3). `stale_at_ms` is TLR-008's mark. Additive and
 * idempotent.
 */
export const pageTextLayersMigration: Migration = {
  id: 701,
  name: 'page-text-layers',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "page_text_layers" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "page_id" TEXT NOT NULL,
      "kind" TEXT NOT NULL,
      "text" TEXT NOT NULL,
      "boxes_json" TEXT NOT NULL,
      "revision" INTEGER NOT NULL DEFAULT 0,
      "stale_at_ms" INTEGER,
      "model_version" TEXT,
      "confidence" REAL,
      "rtl" INTEGER NOT NULL DEFAULT 0,
      "created_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "page_text_layers_page_idx" ON "page_text_layers" ("page_id");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "page_text_layers_stale_idx" ON "page_text_layers" ("stale_at_ms");`,
    )
  },
}
