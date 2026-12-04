import type { Migration } from './runner'

/**
 * 665, handwriting in search (SRCH-1, spec 18/17 LSR-005).
 *
 * `ink_search_optin` holds one row per notebook the reader asked to make searchable; nothing is recognized or
 * indexed without it. `ink_recognized_pages` holds the recognized text, one row per ink page keyed by the page key
 * (`owner_type:owner_id:page_no`, the same key `ink_pages` uses), so a re-run replaces the row. Derived data, per
 * device, never synced. Additive and idempotent.
 */
export const inkSearchMigration: Migration = {
  id: 665,
  name: 'ink-search',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS ink_search_optin (
        owner_type TEXT NOT NULL,
        owner_id TEXT NOT NULL,
        opted_in_at TEXT NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS ink_search_optin_owner_uq
        ON ink_search_optin (owner_type, owner_id);

      CREATE TABLE IF NOT EXISTS ink_recognized_pages (
        page_key TEXT PRIMARY KEY NOT NULL,
        owner_type TEXT NOT NULL,
        owner_id TEXT NOT NULL,
        page_no INTEGER NOT NULL DEFAULT 0,
        text TEXT NOT NULL,
        confidence REAL NOT NULL,
        model_version TEXT NOT NULL,
        recognized_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS ink_recognized_pages_owner_idx
        ON ink_recognized_pages (owner_type, owner_id);
    `)
  },
}
