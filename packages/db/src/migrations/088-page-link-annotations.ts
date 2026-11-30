import type { Migration } from './runner'

/**
 * Link types and link context on page links (spec 05 KNW-180, KNW-181). The link index is rebuilt
 * from page bodies on every page write, so the annotation lives in its own table keyed by where the
 * link was written (page, block, occurrence) and survives a rebuild. Additive and idempotent.
 */
export const pageLinkAnnotationsMigration: Migration = {
  id: 88,
  name: 'page-link-annotations',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_link_annotations (
        id TEXT PRIMARY KEY NOT NULL,
        workspace_id TEXT NOT NULL,
        page_id TEXT NOT NULL,
        source_block_id TEXT NOT NULL,
        occurrence INTEGER NOT NULL,
        target_page_id TEXT,
        type TEXT NOT NULL DEFAULT 'related',
        context TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS page_link_annotations_link_idx
        ON page_link_annotations(page_id, source_block_id, occurrence);
      CREATE INDEX IF NOT EXISTS page_link_annotations_workspace_idx
        ON page_link_annotations(workspace_id);
      CREATE INDEX IF NOT EXISTS page_link_annotations_target_idx
        ON page_link_annotations(target_page_id);
    `)
  },
}
