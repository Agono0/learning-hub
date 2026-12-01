import type { Migration } from './runner'

/**
 * 290, link stats cache (lane A4, spec 05 KNW-160 rule 5).
 *
 * One row per workspace holding the last vault link report as JSON and when it was computed, so the
 * report can state its time and show a stale marker once the link index has been written after it.
 * A cache, never a source of truth: deleting a row only makes the next read recompute. Additive and
 * idempotent.
 */
export const linkStatsCacheMigration: Migration = {
  id: 290,
  name: 'link-stats-cache',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "link_stats_cache" (
      "workspace_id" TEXT PRIMARY KEY NOT NULL,
      "payload" TEXT NOT NULL,
      "index_built_at" INTEGER,
      "computed_at" INTEGER NOT NULL
    );`)
  },
}
