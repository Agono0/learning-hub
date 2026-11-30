import type { Migration } from './runner'

/**
 * Quarantine for damaged index rows (spec 05 KNW-244). A repair moves the offending rows here
 * before rebuilding, so the evidence survives the repair, and keeps them for 30 days. A quarantine
 * row is evidence only: nothing serves a result from it. Additive.
 */
export const indexQuarantineMigration: Migration = {
  id: 164,
  name: 'index-quarantine',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS link_index_quarantine (
        id TEXT PRIMARY KEY NOT NULL,
        workspace_id TEXT NOT NULL,
        row_key TEXT NOT NULL,
        page_id TEXT,
        reason TEXT NOT NULL,
        payload TEXT NOT NULL,
        quarantined_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS link_index_quarantine_workspace_idx
        ON link_index_quarantine(workspace_id, quarantined_at);
    `)
  },
}
