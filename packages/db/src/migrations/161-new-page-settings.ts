import type { Migration } from './runner'

/**
 * The workspace's new page rules (spec 04 PGS-122, PGS-870). Page workspaces keep their settings in
 * `note_system_settings`, one row per workspace, so the rules get five columns there instead of a
 * table of their own. Additive: every column is nullable, and a workspace that never set one reads
 * the default from core.
 */
export const newPageSettingsMigration: Migration = {
  id: 161,
  name: 'new-page-settings',
  up(ctx) {
    const columns = [
      'ADD COLUMN default_parent_id TEXT',
      'ADD COLUMN title_template TEXT',
      'ADD COLUMN default_template_id TEXT',
      'ADD COLUMN autofocus_title INTEGER',
      'ADD COLUMN auto_cards INTEGER',
    ]
    for (const column of columns) {
      try {
        ctx.raw.exec(`ALTER TABLE note_system_settings ${column}`)
      } catch {
        // A column that already exists is not an error: this migration must be safe to re-apply.
      }
    }
  },
}
