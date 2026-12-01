import type { Migration } from './runner'

/**
 * 302, how often each blocked host was attempted (lane A6, spec 37).
 *
 * One row per host, counted by the decision endpoint that runs outside the
 * extension worker. The editor sorts by hits so the sites that actually cost
 * the user time come first, and the blocked page can say "you tried this 14
 * times this month" without scanning an event log.
 *
 * The row is an aggregate, not an audit trail: the append-only decision log
 * (migration 306) keeps the individual decisions. Additive and idempotent.
 */
export const focusBlocklistHitsMigration: Migration = {
  id: 302,
  name: 'focus-blocklist-hits',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "focus_blocklist_hits" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "host" TEXT NOT NULL,
      "pattern" TEXT,
      "hits" INTEGER NOT NULL DEFAULT 0,
      "first_hit_at" TEXT NOT NULL,
      "last_hit_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "focus_blocklist_hits_host_uq" ON "focus_blocklist_hits" ("host");`,
    )
  },
}
