/**
 * 077, calm sky (L3, spec 07/MKT-39603).
 *
 * Additive: one column on `user_world_settings`, default 0 (clouds and
 * fireflies move as before). A row written before this migration reads 0.
 */
import type { Migration } from './runner'

export const calmSkyMigration: Migration = {
  id: 77,
  name: 'calm-sky',
  up(ctx) {
    ctx.addColumn('user_world_settings', 'calm_sky', 'INTEGER NOT NULL DEFAULT 0')
  },
}
