import type { Migration } from './runner'

/**
 * Property conversions an author may undo (spec 19.3 DBS-064).
 *
 * One row per conversion, holding the undo entry the rule built: the previous property and every
 * changed cell's value before the conversion. The rules are `@learning-hub/core/databases/convert`;
 * this table only keeps their undo entry so a reload does not lose it.
 *
 * Number 671, assigned to section 6 slice I. Additive and idempotent.
 */
export const databasePropertyConversionsMigration: Migration = {
  id: 671,
  name: 'database-property-conversions',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS db_property_conversions (
        id TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL,
        database_id TEXT NOT NULL,
        property_id TEXT NOT NULL,
        from_type TEXT NOT NULL,
        to_type TEXT NOT NULL,
        undo TEXT NOT NULL,
        at INTEGER NOT NULL,
        undone_at INTEGER
      );
    `)
    ctx.createIndex('db_property_conversions_db_idx', 'db_property_conversions', [
      'workspace_id',
      'database_id',
      'at',
    ])
  },
}
