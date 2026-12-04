import type { Migration } from './runner'

/**
 * Human readable page ids (spec 05.34 KNW-480): the workspace's chosen format and the counter that
 * only moves forward, so a purged page's number is never reused (rule 6).
 *
 * Number 699, reserved for section 6 slice S6-AJ. Additive and idempotent.
 */
export const workspaceHumanIdsMigration: Migration = {
  id: 694,
  name: 'workspace-human-ids',
  up(ctx) {
    if (!ctx.hasTable('workspace_human_ids')) {
      ctx.raw.exec(
        `CREATE TABLE workspace_human_ids (
           workspace_id TEXT PRIMARY KEY NOT NULL,
           format TEXT,
           counter INTEGER NOT NULL DEFAULT 0,
           updated_at INTEGER NOT NULL
         )`,
      )
    }
  },
}
