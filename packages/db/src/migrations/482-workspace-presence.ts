import type { Migration } from './runner'

/**
 * A member's name and color in one page workspace (spec 09 COL-1110 to COL-1115): the display name
 * others see, the palette index they picked, and when they left. Additive and idempotent.
 */
export const workspacePresenceMigration: Migration = {
  id: 482,
  name: 'workspace-presence',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_workspace_presence (
        workspace_id TEXT NOT NULL,
        member_id TEXT NOT NULL,
        display_name TEXT,
        color_index INTEGER,
        young INTEGER NOT NULL DEFAULT 0,
        joined_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        removed_at INTEGER,
        PRIMARY KEY (workspace_id, member_id)
      );
      CREATE INDEX IF NOT EXISTS page_workspace_presence_active_idx
        ON page_workspace_presence (workspace_id, removed_at);
    `)
  },
}
