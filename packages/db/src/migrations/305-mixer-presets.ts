import type { Migration } from './runner'

/**
 * 305, saved mixer presets (lane A6, spec 08 AMB-103).
 *
 * A preset is channels only: sound, volume, on, pan and seed. Background and
 * timer stay with the scene, so one preset works in every scene (AMB-103 rule
 * 1). The core model shipped in packages/core/src/audio/presets.ts and had no
 * store; this is the store.
 *
 * scene_id records where the preset was captured from for the "used in" line.
 * It is not a foreign key on purpose: deleting a scene keeps its presets.
 * Additive and idempotent.
 */
export const mixerPresetsMigration: Migration = {
  id: 305,
  name: 'mixer-presets',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "mixer_presets" (
      "id" TEXT PRIMARY KEY,
      "name" TEXT NOT NULL,
      "channels" TEXT NOT NULL,
      "scene_id" TEXT,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL
    );`)
    ctx.createIndex('mixer_presets_created_idx', 'mixer_presets', ['created_at'])
  },
}
