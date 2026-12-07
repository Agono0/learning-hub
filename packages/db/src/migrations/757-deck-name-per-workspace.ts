import type { Migration } from './runner'

/**
 * A deck name is unique inside a workspace, not across the install.
 *
 * The old index was unique on `name` alone, so the first workspace to take "Biology" stopped every
 * other workspace from using it - a tenancy bug wearing a naming bug's clothes, since a deck is
 * content and content is workspace-owned (#2421). Two workspaces may now each hold a deck called
 * "Biology"; one workspace still cannot hold two.
 *
 * No data fix: the old index was stricter than the new one, so every row that satisfied it satisfies
 * this. Rows written before the content family carried a workspace have `workspace_id` NULL and are
 * therefore unique among themselves, exactly as they were.
 */
export const deckNamePerWorkspaceMigration: Migration = {
  id: 757,
  name: 'deck-name-per-workspace',
  up(ctx) {
    if (!ctx.hasTable('decks')) return
    ctx.raw.exec(`DROP INDEX IF EXISTS decks_name_idx;`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS decks_workspace_name_idx ON decks (workspace_id, name);`,
    )
  },
}
