import type { Migration } from './runner'

/**
 * 301, the user-maintained site block list (lane A6, spec 37 LOK-101 extension).
 *
 * Max Focus shipped an allowlist: while a lock runs, everything outside the
 * frozen list is redirected. That model has no way to say "these sites cost me
 * an hour" for the rest of the day. This table is that list.
 *
 * Entries are stored normalized (`parseBlockEntry` in core does the parsing),
 * so matching never depends on what the user typed, and a unique index on
 * (pattern, scope) makes re-adding a site a no-op instead of a duplicate row.
 * Additive and idempotent.
 */
export const focusBlocklistMigration: Migration = {
  id: 301,
  name: 'focus-blocklist',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "focus_blocklist" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "pattern" TEXT NOT NULL,
      "scope" TEXT NOT NULL DEFAULT 'suffix',
      "note" TEXT,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "focus_blocklist_pattern_uq" ON "focus_blocklist" ("pattern", "scope");`,
    )
  },
}
