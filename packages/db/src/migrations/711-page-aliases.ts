import { normalizePageTarget } from '@learning-hub/core/pages/normalize'
import type { Migration } from './runner'

/**
 * Page aliases a person writes (KNW-282, spec 05.15). Number 711.
 *
 * The alias rows already exist: `workspace_page_aliases` is what the link resolver reads
 * (`resolvePageTarget`), what the index writer passes in, and what the vault import projects a note
 * title into. This migration adds the one thing the table never had, the normalized form of the
 * alias, so a clash is decided on the same rule the resolver matches on: case, spacing, Arabic
 * letter variants and diacritics all collapse. Without it "Cafe" and "cafe" are two rows that both
 * match one typed link, and the resolver answers ambiguous instead of opening a page.
 *
 * Additive and idempotent. The index is not unique on purpose: rows written before this column
 * existed can already normalize alike (an Arabic title with and without a hamza), so a unique index
 * over them would fail the migration and stop the app opening. Uniqueness is decided in the one
 * write path (`repos/page-aliases.ts`), where a refusal can name the page that owns the name
 * instead of silently deleting a person's alias.
 */
export const pageAliasesMigration: Migration = {
  id: 711,
  name: 'page-aliases',
  up(ctx) {
    ctx.addColumn('workspace_page_aliases', 'normalized', 'TEXT')
    if (ctx.hasTable('workspace_page_aliases')) {
      const rows = ctx.raw
        .prepare(
          `SELECT workspace_id AS workspaceId, alias FROM workspace_page_aliases
             WHERE normalized IS NULL OR normalized = ''`,
        )
        .all() as { workspaceId: string; alias: string }[]
      const update = ctx.raw.prepare(
        `UPDATE workspace_page_aliases SET normalized = ?
           WHERE workspace_id = ? AND alias = ? AND (normalized IS NULL OR normalized = '')`,
      )
      for (const row of rows) update.run(normalizePageTarget(row.alias), row.workspaceId, row.alias)
    }
    ctx.createIndex('workspace_page_aliases_page_idx', 'workspace_page_aliases', [
      'workspace_id',
      'page_id',
    ])
    ctx.createIndex('workspace_page_aliases_normalized_idx', 'workspace_page_aliases', [
      'workspace_id',
      'normalized',
    ])
  },
}
