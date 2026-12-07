/** Split from schema.ts — // ─── Database import runs and export audit (bundle 10, DBS-314 and DBS-177) ── */

import { sqliteTable as table, integer, primaryKey, text, index } from 'drizzle-orm/sqlite-core'
import type { RememberedColumn } from '@learning-hub/core/databases/import-mapping-memory'

// ─── Database import runs and export audit (bundle 10, DBS-314 and DBS-177) ──
//
// Both tables are device-local (sync.ts SKIP_TABLES). A run lists exactly what
// one import created so rollback can remove exactly that; `stamp` is the
// timestamp the import gave its rows, so a row with a later updated time was
// edited after the import. Audit rows are one per export.

export const databaseImportRuns = table(
  'database_import_runs',
  {
    id: text('id').primaryKey(),
    databaseId: text('database_id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    source: text('source').$type<'csv' | 'json' | 'trello' | 'markdown'>().notNull(),
    createdDatabase: integer('created_database', { mode: 'boolean' }).notNull().default(false),
    rowIds: text('row_ids', { mode: 'json' }).$type<string[]>().notNull(),
    propertyIds: text('property_ids', { mode: 'json' }).$type<string[]>().notNull(),
    options: text('options', { mode: 'json' })
      .$type<{ propertyId: string; optionId: string }[]>()
      .notNull(),
    stamp: integer('stamp').notNull(),
    createdAt: integer('created_at').notNull(),
    rolledBackAt: integer('rolled_back_at'),
  },
  (t) => [index('database_import_runs_db_idx').on(t.databaseId, t.createdAt)],
)
export type DatabaseImportRunRow = typeof databaseImportRuns.$inferSelect

// DBS-312: the last mapping per (database, source signature). `columns` holds
// the remembered column list from core `rememberColumns`.
export const databaseImportMappings = table(
  'database_import_mappings',
  {
    databaseId: text('database_id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    signature: text('signature').notNull(),
    columns: text('columns', { mode: 'json' }).$type<RememberedColumn[]>().notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.databaseId, t.signature] })],
)

export const databaseExportAudit = table(
  'database_export_audit',
  {
    id: text('id').primaryKey(),
    databaseId: text('database_id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    format: text('format').$type<'csv' | 'markdown' | 'json'>().notNull(),
    rowCount: integer('row_count').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('database_export_audit_db_idx').on(t.databaseId, t.createdAt)],
)
export type DatabaseExportAuditRow = typeof databaseExportAudit.$inferSelect
