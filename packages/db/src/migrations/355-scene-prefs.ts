/**
 * 355, which scenes the list leaves out (lane A6, spec 08 AMB-14100).
 *
 * A hidden scene is a preference about the list, not a property of the scene, so
 * it gets its own row instead of a column on `scenes`: the scene document stays
 * shareable without carrying someone else's hidden flag. One row per scene, so a
 * hide and an unhide are both a single upsert and the last write wins across
 * devices (AMB-14103). Additive and idempotent.
 */
import type { Migration } from './runner'

export const scenePrefsMigration: Migration = {
  id: 355,
  name: 'scene-prefs',
  up(ctx) {
    ctx.raw.exec(
      `CREATE TABLE IF NOT EXISTS "scene_prefs" (
        "scene_id" TEXT PRIMARY KEY NOT NULL,
        "hidden" INTEGER NOT NULL DEFAULT 0,
        "updated_at" TEXT NOT NULL
      );`,
    )
  },
}
