/**
 * 508, the no-copy flag on a page (lane L4c, spec 09 COL-431 rule 4).
 *
 * An owner can mark a page no-copy. It blocks whole-page copy and leaves snippet copy alone, so the
 * flag is additive on `workspace_pages` and defaults to false. Fresh databases already have the
 * column from the schema, so this goes through `ctx.addColumn`. Additive, idempotent.
 */
import type { Migration } from './runner'

export const pagesNoCopyMigration: Migration = {
  id: 508,
  name: 'pages-no-copy',
  up(ctx) {
    ctx.addColumn('workspace_pages', 'no_copy', 'INTEGER NOT NULL DEFAULT 0')
  },
}
