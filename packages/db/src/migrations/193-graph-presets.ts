import type { Migration } from './runner'

/**
 * Saved graph filters and presets (spec 05.22 KNW-360 and KNW-363/364, lane 7 block 193-198).
 * Two new tables, additive only. `schema.ts` is the source of truth; this brings existing
 * databases up to it. Sync registration (KNW-363 rule 8: presets sync across devices) happens at
 * integration: the lane does not edit the sync lists.
 */
export const graphPresetsMigration: Migration = {
  id: 193,
  name: 'graph-presets',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS graph_filters (
        id TEXT PRIMARY KEY,
        owner_id TEXT NOT NULL,
        name TEXT NOT NULL,
        filter_json TEXT NOT NULL,
        scope TEXT NOT NULL DEFAULT 'personal',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `)
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS graph_presets (
        id TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL REFERENCES page_workspaces(id),
        owner_id TEXT NOT NULL,
        name TEXT NOT NULL,
        filter_json TEXT NOT NULL,
        groups_json TEXT NOT NULL,
        depth INTEGER NOT NULL DEFAULT 2,
        direction TEXT NOT NULL DEFAULT 'both',
        display_json TEXT NOT NULL,
        layout_seed TEXT,
        scope TEXT NOT NULL DEFAULT 'personal',
        is_default_graph INTEGER NOT NULL DEFAULT 0,
        is_default_local INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `)
    ctx.createIndex('graph_presets_owner_name_uq', 'graph_presets', ['owner_id', 'name'], {
      unique: true,
    })
    ctx.createIndex('graph_presets_workspace_idx', 'graph_presets', ['workspace_id', 'owner_id'])
  },
}
