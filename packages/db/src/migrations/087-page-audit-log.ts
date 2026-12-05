import type { Migration } from './runner'

/**
 * The page audit log (spec 04 PGS-560 to PGS-562). One row per change a page went through, written
 * by the route that made the change, so the log says what happened rather than what a later diff
 * guesses. Additive and idempotent.
 */
export const pageAuditLogMigration: Migration = {
  id: 87,
  name: 'page-audit-log',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_audit_log (
        id TEXT PRIMARY KEY NOT NULL,
        workspace_id TEXT NOT NULL,
        page_id TEXT NOT NULL,
        actor_id TEXT NOT NULL DEFAULT 'local',
        action TEXT NOT NULL,
        detail TEXT,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS page_audit_log_page_idx ON page_audit_log(page_id, created_at);
      CREATE INDEX IF NOT EXISTS page_audit_log_workspace_idx
        ON page_audit_log(workspace_id, created_at);
    `)
  },
}
