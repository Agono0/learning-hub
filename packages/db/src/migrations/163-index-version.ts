import type { Migration } from './runner'

/**
 * The application index version the stored link index was built with (spec 05 KNW-243 rule 4). A
 * mismatch at startup is a rebuild, not a wrong read, so the version has to survive restarts.
 * Additive: the column is nullable, and a workspace that never recorded one reads as unknown.
 */
export const indexVersionMigration: Migration = {
  id: 163,
  name: 'index-version',
  up(ctx) {
    try {
      ctx.raw.exec('ALTER TABLE link_index_state ADD COLUMN index_version INTEGER')
    } catch {
      // A column that already exists is not an error: this migration must be safe to re-apply.
    }
  },
}
