import type { Migration } from './runner'

/**
 * Per-person home preferences (spec 04.44 PGS-550, PGS-551): the layout a person arranged, their
 * landing choice and the workspace notes they dismissed, keyed by workspace and actor.
 *
 * Number 697, reserved for section 6 slice S6-AJ. Additive and idempotent.
 */
export const homePrefsMigration: Migration = {
  id: 692,
  name: 'home-prefs',
  up(ctx) {
    if (!ctx.hasTable('home_prefs')) {
      ctx.raw.exec(
        `CREATE TABLE home_prefs (
           workspace_id TEXT NOT NULL,
           actor_id TEXT NOT NULL,
           layout TEXT NOT NULL DEFAULT '[]',
           landing TEXT NOT NULL DEFAULT '{}',
           dismissed_note_ids TEXT NOT NULL DEFAULT '[]',
           updated_at INTEGER NOT NULL,
           PRIMARY KEY (workspace_id, actor_id)
         )`,
      )
    }
  },
}
