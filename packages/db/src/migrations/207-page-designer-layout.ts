import type { Migration } from './runner'

/**
 * 207, page designer layouts (lane L11b, spec 06.01 DSG-001.4, DSG-007).
 *
 * One additive table for saved `LayoutDoc` documents. Syncs by `layout_id` (sync.ts natural key); archived rows
 * stay so a multi-device merge cannot resurrect a removed layout. Idempotent.
 */
export const pageDesignerLayoutMigration: Migration = {
  id: 207,
  name: 'page-designer-layout',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "designer_layouts" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "layout_id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "surface" TEXT NOT NULL,
      "doc" TEXT NOT NULL,
      "position" INTEGER NOT NULL DEFAULT 0,
      "archived_at" TEXT,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "designer_layouts_layout_id_uq" ON "designer_layouts" ("layout_id");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "designer_layouts_surface_idx" ON "designer_layouts" ("surface", "position");`,
    )
  },
}
