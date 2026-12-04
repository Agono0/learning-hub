import type { Migration } from './runner'

/**
 * 696, the settings sync log (SET-2, spec 13.05).
 *
 * One table, `settings_sync_writes`: the newest write of each account-scope setting, keyed by the
 * account and the setting id, with the encoded value, the device and the server time it was
 * accepted. Server-local (sync.ts SKIP_TABLES), since it is the log the devices sync through.
 *
 * Additive and idempotent: `CREATE TABLE IF NOT EXISTS`, so a fresh database built from `schema.ts`
 * is already current and this step changes nothing.
 */
export const settingsSyncWritesMigration: Migration = {
  id: 696,
  name: 'settings-sync-writes',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS settings_sync_writes (
        account_id TEXT NOT NULL,
        key TEXT NOT NULL,
        value TEXT NOT NULL,
        device TEXT NOT NULL,
        at INTEGER NOT NULL,
        PRIMARY KEY (account_id, key)
      );
      CREATE INDEX IF NOT EXISTS settings_sync_writes_at_idx
        ON settings_sync_writes (account_id, at);
    `)
  },
}
