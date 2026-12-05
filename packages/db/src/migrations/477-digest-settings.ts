import type { Migration } from './runner'

/**
 * Per-person digest settings (spec 09 COL-039 rule 1): how often a digest runs, the
 * local hour a daily one lands, whether email is on, and the quiet window it must
 * not land in. Additive and idempotent.
 */
export const digestSettingsMigration: Migration = {
  id: 477,
  name: 'digest-settings',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS digest_settings (
        user_id TEXT PRIMARY KEY NOT NULL,
        frequency TEXT,
        local_hour INTEGER NOT NULL DEFAULT 8,
        email_enabled INTEGER NOT NULL DEFAULT 0,
        quiet_start INTEGER,
        quiet_end INTEGER,
        updated_at INTEGER NOT NULL
      );
    `)
  },
}
