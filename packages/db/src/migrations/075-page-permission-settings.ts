import type { Migration } from './runner'

/**
 * Page permission settings (spec 04 PGS-321, PGS-322): whether the page follows its parent and
 * the state of its link. A separate table instead of columns on `workspace_pages`, which other
 * lanes own. Additive and idempotent.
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
    `)
  },
}
