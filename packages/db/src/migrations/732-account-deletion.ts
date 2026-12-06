import type { Migration } from './runner'

/**
 * 732, account deletion (spec 22.17). The number moved: this migration was 723, and #3763 pushed a
 * 723 of its own first, so 723 belongs to it. 724 to 728 are taken on main or by open lanes, 729 is
 * #4363, 730 is #4407 and 731 is #3763's second number, so this is 732, the first free id above them.
 * The ids must stay strictly increasing for `assertMigrationOrder`.
 *
 * Four new tables, nothing existing changes shape:
 *
 *   deletion_requests  the request, its scope, the counts the person was shown and the date
 *   deletion_runs      counts per registry entry and the backup generation, no identifier
 *   deletion_pauses    why a deletion is waiting for a person, and how it was resolved
 *   deletion_audit     one row per deleted account, holding the irreversible ref and the counts
 *
 * The runtime DDL in `schema-ddl.ts` builds all four from `schema.ts` on a fresh database before
 * any migration runs, so every statement here is `IF NOT EXISTS`: it only reaches a database that
 * predates this layer.
 */
export const accountDeletionMigration: Migration = {
  id: 732,
  name: 'account-deletion',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS deletion_requests (
        id TEXT PRIMARY KEY,
        account_id TEXT NOT NULL,
        scope TEXT NOT NULL,
        counts_json TEXT NOT NULL DEFAULT '{}',
        requested_at TEXT NOT NULL,
        scheduled_for TEXT NOT NULL,
        state TEXT NOT NULL DEFAULT 'scheduled',
        attempts INTEGER NOT NULL DEFAULT 0,
        reminders_sent INTEGER NOT NULL DEFAULT 0,
        last_error TEXT,
        cancelled_at TEXT,
        completed_at TEXT
      );
      CREATE INDEX IF NOT EXISTS deletion_requests_account_idx ON deletion_requests (account_id);
      CREATE INDEX IF NOT EXISTS deletion_requests_state_idx ON deletion_requests (state);

      CREATE TABLE IF NOT EXISTS deletion_runs (
        id TEXT PRIMARY KEY,
        started_at TEXT NOT NULL,
        finished_at TEXT NOT NULL,
        accounts_completed INTEGER NOT NULL DEFAULT 0,
        accounts_failed INTEGER NOT NULL DEFAULT 0,
        counts_json TEXT NOT NULL DEFAULT '{}',
        backup_generation TEXT NOT NULL DEFAULT 'none'
      );

      CREATE TABLE IF NOT EXISTS deletion_pauses (
        id TEXT PRIMARY KEY,
        request_id TEXT NOT NULL REFERENCES deletion_requests (id) ON DELETE CASCADE,
        reason TEXT NOT NULL,
        raised_at TEXT NOT NULL,
        resolve_after TEXT NOT NULL,
        resolved_at TEXT,
        resolution TEXT
      );
      CREATE INDEX IF NOT EXISTS deletion_pauses_request_idx ON deletion_pauses (request_id);

      CREATE TABLE IF NOT EXISTS deletion_audit (
        id TEXT PRIMARY KEY,
        account_ref TEXT NOT NULL,
        at TEXT NOT NULL,
        counts_json TEXT NOT NULL DEFAULT '{}',
        backup_generation TEXT NOT NULL DEFAULT 'none'
      );
      CREATE INDEX IF NOT EXISTS deletion_audit_ref_idx ON deletion_audit (account_ref);
    `)
  },
}
