import type { Migration } from './runner'

/**
 * 535, the feature-flag store (spec FFL-001 / FFL-002, unit T6).
 *
 *   feature_flags  one row per flag: its name, the gate description, its owner, when it was
 *                  defined, the surfaces it gates and the rollout share.
 *
 * The evaluation rules already live in `@learning-hub/core/flags/evaluate`; what was missing was
 * somewhere to read them from, so this table is the store that hands `evaluateFlag` the snapshot
 * shape it expects. Additive: a database with no rows reads an empty snapshot, and every flag is
 * off, which is what those rules say an unknown flag is.
 */
export const featureFlagsMigration: Migration = {
  id: 535,
  name: 'feature-flags',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS feature_flags (
        name TEXT PRIMARY KEY NOT NULL,
        gates TEXT NOT NULL DEFAULT '',
        owner_id TEXT NOT NULL,
        created_at TEXT NOT NULL,
        surfaces TEXT NOT NULL DEFAULT '',
        rollout_percent INTEGER NOT NULL DEFAULT 0
      );
    `)
  },
}
