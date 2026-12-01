import type { Migration } from './runner'

/** Access requests (spec 04 PGS-323): a person asks for a level on one page. Additive and idempotent. */
export const accessRequestsMigration: Migration = {
  id: 72,
  name: 'access-requests',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS access_requests (
        id TEXT PRIMARY KEY NOT NULL,
        page_id TEXT NOT NULL REFERENCES workspace_pages(id),
        user_id TEXT NOT NULL,
        level TEXT NOT NULL,
        note TEXT NOT NULL,
        state TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        decided_by TEXT,
        decided_at INTEGER
      );
    `)
    ctx.createIndex('access_requests_page_idx', 'access_requests', ['page_id', 'state'])
    ctx.createIndex('access_requests_user_idx', 'access_requests', ['user_id', 'created_at'])
  },
}
