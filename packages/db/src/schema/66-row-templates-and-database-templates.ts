/** Split from schema.ts — row templates and database templates (DBS-075 to DBS-084, DBS-344 to DBS-353) */

import { sqliteTable as table, index, integer, text, uniqueIndex } from 'drizzle-orm/sqlite-core'
import { sql } from 'drizzle-orm'
import { databases } from './25-ambient-focus-bundle-5'

/**
 * A database template: a named snapshot of a database's structure (DBS-075).
 * The payload is versioned JSON (DBS-082) so an older payload can migrate on
 * read; nothing here is a live link to the source database.
 */
export const databaseTemplates = table(
  'database_templates',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    name: text('name').notNull(),
    description: text('description'),
    icon: text('icon'),
    payloadJson: text('payload_json', { mode: 'json' }).notNull(),
    schemaVersion: integer('schema_version').notNull(),
    createdBy: text('created_by').notNull(),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [index('database_templates_workspace_idx').on(t.workspaceId, t.createdAt)],
)

/**
 * A row template: the values and page body a new row starts from (DBS-076).
 * One template per database can be the default (DBS-077), which the partial
 * unique index enforces rather than trusting the caller.
 */
export const rowTemplates = table(
  'row_templates',
  {
    id: text('id').primaryKey(),
    databaseId: text('database_id')
      .notNull()
      .references(() => databases.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    valuesJson: text('values_json', { mode: 'json' }).notNull(),
    bodyJson: text('body_json', { mode: 'json' }).notNull(),
    isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
    position: text('position').notNull(),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [
    index('row_templates_database_idx').on(t.databaseId, t.position),
    uniqueIndex('row_templates_default_idx')
      .on(t.databaseId)
      .where(sql`is_default = 1`),
  ],
)
