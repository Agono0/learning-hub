import type { Migration } from './runner'

/**
 * Tenancy expand step for the content family (#2421, MIG-002): one nullable `workspace_id` on each of
 * the thirteen tables in `schema/01-content.ts`.
 *
 * Nullable, and nothing reads it yet, because this is only step 1 of the programme. Making it
 * not-null needs every repo that writes these tables to take a required scope argument first, and
 * that is the wide change the issue describes; a NOT NULL column here would fail every existing
 * writer the moment it landed.
 *
 * The backfill fills what it can actually know: when the install has exactly one workspace, every
 * content row in it is that workspace's, so each NULL becomes its id. With no workspace (a
 * single-device install, which has no workspace row at all) and with several (a hosted install whose
 * rows cannot be attributed from data these tables do not carry), the column stays NULL. NULL means
 * "the install's own content", which is exactly what those rows were before this migration, so no
 * row changes meaning.
 */
export const CONTENT_TENANCY_TABLES = [
  'notes',
  'note_links',
  'note_bullets',
  'decks',
  'saved_selections',
  'deck_settings_undos',
  'deck_presets',
  'card_content_versions',
  'cards',
  'card_replace_undos',
  'revlog',
  'revlog_undos',
  'images',
] as const

export const contentTenancyExpandMigration: Migration = {
  id: 754,
  name: 'content-tenancy-expand',
  up(ctx) {
    for (const table of CONTENT_TENANCY_TABLES) ctx.addColumn(table, 'workspace_id', 'TEXT')
    if (!ctx.hasTable('workspaces')) return
    const workspaces = ctx.raw.prepare('SELECT id FROM workspaces').all() as { id: string }[]
    if (workspaces.length !== 1) return
    const workspaceId = workspaces[0]!.id
    for (const table of CONTENT_TENANCY_TABLES) {
      if (!ctx.hasTable(table)) continue
      ctx.raw
        .prepare(`UPDATE "${table}" SET workspace_id = ? WHERE workspace_id IS NULL`)
        .run(workspaceId)
    }
  },
}
