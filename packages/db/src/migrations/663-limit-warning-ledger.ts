import type { Migration } from './runner'

/**
 * What the owner was last told about each plan limit (WS-2, ALW-002 and ALW-003).
 *
 * One row per workspace and limit: the state the owner was last told and whether they dismissed the
 * notice for the current approach. The decision on top of it is `core/admin/limit-warnings.ts`.
 *
 * Number 663, reserved for section 6 slice E. Additive and idempotent.
 */
export const limitWarningLedgerMigration: Migration = {
  id: 663,
  name: 'limit-warning-ledger',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS limit_warning_ledger (
        workspace_id TEXT NOT NULL REFERENCES workspaces(id),
        limit_key TEXT NOT NULL,
        last_notified_state TEXT NOT NULL,
        dismissed_for_approach INTEGER NOT NULL DEFAULT 0
      );
    `)
    ctx.createIndex(
      'limit_warning_ledger_ws_key_idx',
      'limit_warning_ledger',
      ['workspace_id', 'limit_key'],
      { unique: true },
    )
  },
}
