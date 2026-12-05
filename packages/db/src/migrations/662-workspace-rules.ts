import type { Migration } from './runner'

/**
 * The stored facts behind the workspace rules (WS-1, section 6 slice S6-E).
 *
 * Four tables: one current suspension and one legal hold per workspace, the owner's versioned terms,
 * and who accepted which version through which invitation. The decisions on top of them live in
 * `core/workspace/*`; nothing here decides anything.
 *
 * Number 662, reserved for section 6 slice E. Additive and idempotent.
 */
export const workspaceRulesMigration: Migration = {
  id: 662,
  name: 'workspace-rules',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS workspace_suspensions (
        workspace_id TEXT PRIMARY KEY NOT NULL REFERENCES workspaces(id),
        reason TEXT NOT NULL,
        since_ms INTEGER NOT NULL,
        ends_at_ms INTEGER,
        set_by TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS workspace_legal_holds (
        workspace_id TEXT PRIMARY KEY NOT NULL REFERENCES workspaces(id),
        authority_ref TEXT NOT NULL,
        ends_at_ms INTEGER,
        open_ended INTEGER NOT NULL DEFAULT 0,
        since_ms INTEGER NOT NULL,
        set_by TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS workspace_terms (
        workspace_id TEXT NOT NULL REFERENCES workspaces(id),
        version INTEGER NOT NULL,
        text TEXT NOT NULL,
        set_by TEXT NOT NULL,
        set_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS workspace_terms_acceptances (
        id TEXT PRIMARY KEY NOT NULL,
        workspace_id TEXT NOT NULL REFERENCES workspaces(id),
        member_id TEXT NOT NULL,
        version INTEGER NOT NULL,
        accepted_at TEXT NOT NULL,
        timezone TEXT NOT NULL,
        invitation_id TEXT NOT NULL
      );
    `)
    ctx.createIndex(
      'workspace_terms_ws_version_idx',
      'workspace_terms',
      ['workspace_id', 'version'],
      {
        unique: true,
      },
    )
    ctx.createIndex(
      'workspace_terms_acc_member_idx',
      'workspace_terms_acceptances',
      ['workspace_id', 'member_id', 'version'],
      { unique: true },
    )
  },
}
