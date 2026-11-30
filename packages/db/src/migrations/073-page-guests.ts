import type { Migration } from './runner'

/** Guests (spec 04 PGS-324): the invite and the pages it reaches. Additive and idempotent. */
export const pageGuestsMigration: Migration = {
  id: 73,
  name: 'page-guests',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_guests (
        id TEXT PRIMARY KEY NOT NULL,
        workspace_id TEXT NOT NULL,
        email TEXT NOT NULL,
        level TEXT NOT NULL,
        language TEXT NOT NULL,
        invited_by TEXT NOT NULL,
        invited_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        accepted_at INTEGER,
        removed_at INTEGER,
        user_id TEXT
      );
      CREATE TABLE IF NOT EXISTS guest_page_access (
        guest_id TEXT NOT NULL REFERENCES page_guests(id) ON DELETE CASCADE,
        page_id TEXT NOT NULL REFERENCES workspace_pages(id),
        created_at INTEGER NOT NULL,
        PRIMARY KEY (guest_id, page_id)
      );
    `)
    ctx.createIndex('page_guests_workspace_idx', 'page_guests', ['workspace_id', 'removed_at'])
  },
}
