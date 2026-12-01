import type { Migration } from './runner'

/**
 * 391, page presence (spec 09 COL-002).
 *
 * One row per open tab on a page: who, which device, which tab, the state it reported, the cursor it
 * last sent and when it was last heard. Rows are short lived: the server forgets a tab 60 s after its
 * last heartbeat. Times are epoch milliseconds. Device-local and on the sync skip list, because
 * presence describes who is here now and means nothing in another device's snapshot.
 * Additive and idempotent.
 */
export const presenceSessionsMigration: Migration = {
  id: 391,
  name: 'presence-sessions',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "presence_sessions" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "page_id" TEXT NOT NULL,
      "user_id" TEXT NOT NULL,
      "device_id" TEXT NOT NULL,
      "tab_id" TEXT NOT NULL,
      "state" TEXT NOT NULL,
      "cursor_json" TEXT,
      "last_seen_at" INTEGER NOT NULL,
      "joined_at" INTEGER NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "presence_sessions_tab_uq" ON "presence_sessions" ("page_id", "user_id", "device_id", "tab_id");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "presence_sessions_page_seen_idx" ON "presence_sessions" ("page_id", "last_seen_at");`,
    )
  },
}
