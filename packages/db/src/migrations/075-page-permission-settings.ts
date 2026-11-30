import type { Migration } from './runner'

/**
 * Page permissions (spec 04 PGS-320 to PGS-322): whether the page follows its parent, the state of
 * its link, and the direct rows the dialog lists. Separate tables instead of columns on
 * `workspace_pages`, which other lanes own. Additive and idempotent.
 */
export const pagePermissionSettingsMigration: Migration = {
  id: 75,
  name: 'page-permission-settings',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_permission_settings (
        page_id TEXT PRIMARY KEY NOT NULL REFERENCES workspace_pages(id),
        inherit_permissions INTEGER NOT NULL DEFAULT 1,
        link_state TEXT NOT NULL DEFAULT 'off',
        link_level TEXT NOT NULL DEFAULT 'view',
        link_address TEXT,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS page_share_grants (
        page_id TEXT NOT NULL REFERENCES workspace_pages(id) ON DELETE CASCADE,
        principal_id TEXT NOT NULL,
        level TEXT NOT NULL DEFAULT 'view',
        created_at INTEGER NOT NULL,
        PRIMARY KEY (page_id, principal_id)
      );
      CREATE INDEX IF NOT EXISTS page_share_grants_principal_idx
        ON page_share_grants(principal_id);
    `)
  },
}
