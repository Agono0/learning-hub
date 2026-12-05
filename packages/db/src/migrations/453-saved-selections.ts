/**
 * 453, saved custom selections (lane 11b, spec 10.111 FDK-001).
 *
 * A saved selection keeps the builder's own query parameters, never a frozen card list: membership is
 * recomputed at every open, and no card moves because a selection is a view. Personal and local, so it
 * deletes with the workspace. Additive, idempotent.
 */
import type { Migration } from './runner'

export const savedSelectionsMigration: Migration = {
  id: 453,
  name: 'saved-selections',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "saved_selections" (
      "id" integer PRIMARY KEY AUTOINCREMENT,
      "name" text NOT NULL,
      "query" text NOT NULL,
      "created_at" text NOT NULL,
      "updated_at" text NOT NULL
    )`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "saved_selections_name_idx" ON "saved_selections" ("name")`,
    )
  },
}
