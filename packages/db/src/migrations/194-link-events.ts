import type { Migration } from './runner'

/**
 * 194, link events (lane L2 lane 7, spec 05.23 KNW-370).
 *
 * The link event log: one row per link add or remove so the graph can be
 * rebuilt for a past date. Ids and the actor only, never link text.
 * Local-only: excluded from sync, the public API and published pages.
 * Additive and idempotent.
 */
export const linkEventsMigration: Migration = {
  id: 194,
  name: 'link-events',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "link_events" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL REFERENCES "page_workspaces"("id"),
      "source_id" TEXT NOT NULL,
      "target_id" TEXT,
      "kind" TEXT NOT NULL,
      "actor_id" TEXT NOT NULL,
      "created_at" INTEGER NOT NULL,
      "backfilled" INTEGER NOT NULL DEFAULT 0
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "link_events_workspace_time_idx" ON "link_events" ("workspace_id", "created_at");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "link_events_source_idx" ON "link_events" ("source_id");`,
    )
  },
}
