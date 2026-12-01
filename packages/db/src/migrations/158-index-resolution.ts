import type { Migration } from './runner'

/**
 * How a link resolved, next to what it resolved to (spec 05 KNW-247).
 *
 * `resolved_kind` records which step of the fixed order matched, and `typed_target` keeps the text
 * the person wrote, so a rename can be explained without re-parsing the body. Additive and
 * idempotent: both columns are skipped when they are already there.
 */
export const indexResolutionMigration: Migration = {
  id: 158,
  name: 'index-resolution',
  up(ctx) {
    ctx.addColumn('link_index_rows', 'resolved_kind', 'TEXT')
    ctx.addColumn('link_index_rows', 'typed_target', 'TEXT')
  },
}
