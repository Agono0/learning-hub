import { sql } from 'drizzle-orm'
import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'
import { describe, expect, it } from 'vitest'
import { createIndexSql } from '../src/schema-ddl'

/**
 * ensureSchemaIndexes builds CREATE INDEX statements from the drizzle schema, so a
 * partial unique index must keep its WHERE — a full index would block reusing a
 * tombstoned natural key (the saved-searches name-key bug).
 */
describe('createIndexSql', () => {
  it('keeps a partial unique index predicate', () => {
    const t = sqliteTable(
      'widgets',
      {
        id: integer('id').primaryKey(),
        nameKey: text('name_key').notNull(),
        deletedAt: text('deleted_at'),
      },
      (c) => [
        uniqueIndex('widgets_name_key_uq')
          .on(c.nameKey)
          .where(sql`"deleted_at" IS NULL`),
      ],
    )
    expect(createIndexSql(t)).toEqual([
      'CREATE UNIQUE INDEX IF NOT EXISTS `widgets_name_key_uq` ON `widgets` (`name_key`) WHERE "deleted_at" IS NULL',
    ])
  })
})
