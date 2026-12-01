import type { Migration } from './runner'

/**
 * 415, audit trail integrity (L5c, spec 11 PRM-040 to PRM-047).
 *
 * Extends `workspace_audit_log` (048) instead of adding a second log: actor type, token actor and the
 * principal behind it, surface, job name, a plain-text title snapshot, the capability a denial names,
 * the hash of the previous event (PRM-043) and hashed client metadata (PRM-040 rule 4). Rows that
 * already exist keep their values; `prev_hash` stays null on them, which the chain walk reads as
 * "written before the chain" and skips.
 *
 * Two triggers make the log append-only in the database itself, not only in the repo (PRM-040 rule 7):
 * UPDATE is always refused, and DELETE is refused for any event younger than 30 days, the minimum
 * retention window, so the retention run (PRM-041) can drop old whole days and nothing newer.
 *
 * Also adds `audit_saved_filters` (PRM-045 rule 5). Additive and idempotent. Device-local like the log.
 */
export const auditChainMigration: Migration = {
  id: 491,
  name: 'audit-chain',
  up(ctx) {
    ctx.addColumn('workspace_audit_log', 'actor_type', "TEXT NOT NULL DEFAULT 'principal'")
    ctx.addColumn('workspace_audit_log', 'actor_token_id', 'TEXT')
    ctx.addColumn('workspace_audit_log', 'on_behalf_of', 'TEXT')
    ctx.addColumn('workspace_audit_log', 'surface', "TEXT NOT NULL DEFAULT 'web'")
    ctx.addColumn('workspace_audit_log', 'surface_detail', 'TEXT')
    ctx.addColumn('workspace_audit_log', 'target_title', 'TEXT')
    ctx.addColumn('workspace_audit_log', 'capability_id', 'TEXT')
    ctx.addColumn('workspace_audit_log', 'prev_hash', 'TEXT')
    ctx.addColumn('workspace_audit_log', 'client_meta_json', 'TEXT')
    ctx.createIndex('workspace_audit_log_ws_action_idx', 'workspace_audit_log', [
      'workspace_id',
      'action',
      'at',
    ])

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "audit_saved_filters" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL,
      "principal_id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "filter_json" TEXT NOT NULL,
      "created_at" TEXT NOT NULL
    );`)
    ctx.createIndex(
      'audit_saved_filters_name_uq',
      'audit_saved_filters',
      ['workspace_id', 'principal_id', 'name'],
      { unique: true },
    )

    if (ctx.hasTable('workspace_audit_log')) {
      ctx.raw.exec(`CREATE TRIGGER IF NOT EXISTS "workspace_audit_log_no_update"
        BEFORE UPDATE ON "workspace_audit_log"
        BEGIN
          SELECT RAISE(ABORT, 'workspace_audit_log is append-only');
        END;`)
      ctx.raw.exec(`CREATE TRIGGER IF NOT EXISTS "workspace_audit_log_no_young_delete"
        BEFORE DELETE ON "workspace_audit_log"
        WHEN OLD."at" > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 days')
        BEGIN
          SELECT RAISE(ABORT, 'workspace_audit_log events younger than the minimum retention cannot be deleted');
        END;`)
    }
  },
}
