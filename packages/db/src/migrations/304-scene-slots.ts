import type { Migration } from './runner'

/**
 * 304, the scene a part of the day opens (lane A6, spec 08 AMB-1203).
 *
 * Four slots - morning, day, evening, night - each optionally bound to one
 * scene. One row per slot keeps a rebinding a single upsert, and an empty
 * scene_id means "no scene for this part of the day", which the resolver treats
 * as a fallback to the previous slot rather than an error.
 *
 * scene_id is deliberately not a foreign key: deleting a scene must leave the
 * slot pointing at nothing (and the resolver falls back), not fail the delete
 * or cascade. Additive and idempotent.
 */
export const sceneSlotsMigration: Migration = {
  id: 304,
  name: 'scene-slots',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "scene_slots" (
      "slot" TEXT PRIMARY KEY,
      "scene_id" TEXT,
      "updated_at" TEXT NOT NULL
    );`)
    ctx.createIndex('scene_slots_scene_idx', 'scene_slots', ['scene_id'])
  },
}
