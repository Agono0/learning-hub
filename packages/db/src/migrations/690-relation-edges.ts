import type { Migration } from './runner'

/**
 * 690, the stored relation edges of the knowledge graph (KNW-531, section 6 slice S6-X). Setting a
 * relation writes one edge per target, clearing it deletes them, and a change applies only the
 * difference (core `knowledge-graph/relation-sync`). A two-way relation's reverse edge is virtual
 * and never has a row. The pinned related pages of a page (PGS-473) are the relation source today:
 * property `pinned` is two-way, `pinned-one-way` is not. The backfill writes the edges of every pin
 * that already exists, so the panel does not start empty. Additive and idempotent, device-local.
 */
export const relationEdgesMigration: Migration = {
  id: 690,
  name: 'relation-edges',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_relation_edges (
        workspace_id TEXT NOT NULL,
        source_id TEXT NOT NULL,
        target_id TEXT NOT NULL,
        kind TEXT NOT NULL DEFAULT 'relation',
        property_name TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (source_id, target_id, kind, property_name)
      );
      CREATE INDEX IF NOT EXISTS page_relation_edges_target_idx
        ON page_relation_edges(workspace_id, target_id);
    `)
    // The pins this backfills live in a table this step does not create. Absent means there is
    // nothing to copy, not that the run should abort (#6684).
    if (!ctx.hasTable('page_relations')) return
    ctx.raw.exec(`
      INSERT OR IGNORE INTO page_relation_edges
        (workspace_id, source_id, target_id, kind, property_name, created_at)
        SELECT workspace_id, page_id, other_id, 'relation',
               CASE WHEN one_way = 1 THEN 'pinned-one-way' ELSE 'pinned' END, created_at
        FROM page_relations;
    `)
  },
}
