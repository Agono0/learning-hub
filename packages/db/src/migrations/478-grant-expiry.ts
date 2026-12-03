import type { Migration } from './runner'

/**
 * Temporary page grants (spec 09 COL-1170): an end time on a share row, and a log of every extension
 * and early end. The column is nullable, so every existing grant stays permanent and nothing has to
 * be rewritten.
 */
export const grantExpiryMigration: Migration = {
  id: 478,
  name: 'grant-expiry',
  up(ctx) {
    const cols = ctx.raw.prepare('PRAGMA table_info(page_share_grants)').all() as { name: string }[]
    if (!cols.some((column) => column.name === 'expires_at')) {
      ctx.raw.exec('ALTER TABLE page_share_grants ADD COLUMN expires_at INTEGER;')
    }
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_grant_changes (
        id TEXT PRIMARY KEY NOT NULL,
        page_id TEXT NOT NULL,
        principal_id TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        old_end INTEGER,
        new_end INTEGER,
        at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS page_grant_changes_page_idx
        ON page_grant_changes (page_id, at);
    `)
  },
}
