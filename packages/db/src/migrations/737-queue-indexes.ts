import type { Migration } from './runner'

/**
 * 737, the two indexes the hot reads were missing (#3159 rows 11 and 12).
 *
 * `deck_settings_undos` had no secondary index at all while every undo read filters by deck and
 * wants the newest row, so it scanned the table and sorted it in JS. `workspace_page_links`
 * indexes `target_page_id` but its primary key leads with `source_block_id`, so a read by source
 * page could use neither: `pages/dead-ends` and the graph fingerprint both filter on it.
 *
 * Additive and idempotent: `createIndex` is CREATE INDEX IF NOT EXISTS and skips a missing table,
 * and a database built from `schema.ts` already has both indexes.
 *
 * The number was 717 when this was cut, and main already holds 717 (`form-key-unique`), so the
 * re-cut takes 737 and keeps `assertMigrationOrder`'s strictly increasing ids intact.
 */
export const queueIndexesMigration: Migration = {
  id: 737,
  name: 'queue-indexes',
  up(ctx) {
    ctx.createIndex('deck_settings_undos_deck_idx', 'deck_settings_undos', [
      'deck_id',
      'created_at',
    ])
    ctx.createIndex('workspace_page_links_source_idx', 'workspace_page_links', ['source_page_id'])
  },
}
