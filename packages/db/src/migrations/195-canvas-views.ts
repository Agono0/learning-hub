import type { Migration } from './runner'

/**
 * 195, canvas views (lane L2 lane 7, spec 05.46 KNW-593).
 *
 * Bookmarked board views: a saved position and zoom with a name, shared
 * with the board. Synced with its canvas; the natural key is
 * (canvas_id, name) with a unique index, and updated_at/deleted_at order
 * the sync. Additive and idempotent.
 */
export const canvasViewsMigration: Migration = {
  id: 195,
  name: 'canvas-views',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "canvas_views" (
      "id" TEXT PRIMARY KEY,
      "canvas_id" INTEGER NOT NULL REFERENCES "canvases"("id"),
      "name" TEXT NOT NULL,
      "x" REAL NOT NULL,
      "y" REAL NOT NULL,
      "zoom" REAL NOT NULL,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL,
      "deleted_at" TEXT
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "canvas_views_canvas_name_uq" ON "canvas_views" ("canvas_id", "name");`,
    )
  },
}
