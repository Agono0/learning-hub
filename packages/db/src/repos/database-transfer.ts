import { eq } from 'drizzle-orm'
import { newBlockId } from '@learning-hub/core/blocks/index'
import { between } from '@learning-hub/core/blocks/order'
import { createPage, type Page } from '@learning-hub/core/pages/index'
import {
  planDatabaseImport,
  type DatabaseImportInput,
} from '@learning-hub/core/databases/csv-import'
import { exportDatabaseCsv } from '@learning-hub/core/databases/csv-export'
import { exportDatabaseMarkdown } from '@learning-hub/core/databases/markdown-export'
import { dbAssert, validateRow, type DatabaseView } from '@learning-hub/core/databases/index'
import { getDb, type LearningHubDB } from '../index'
import { withTransaction } from '../transaction'
import {
  workspacePages,
  workspacePageBodies,
  databaseRows,
  databaseValues,
  databaseProperties,
} from '../schema'
import { getStoredDatabase, assertDatabaseEditable } from './databases'

/** One transaction protects both new row pages and their typed values/options. No existing row is updated. */
export function importStoredDatabase(
  id: string,
  workspaceId: string,
  input: DatabaseImportInput,
  fingerprint?: string,
  db: LearningHubDB = getDb(),
) {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const state = getStoredDatabase(id, workspaceId, handle)
    assertDatabaseEditable(state, handle)
    const plan = planDatabaseImport(state, input)
    if (fingerprint === undefined) return { committed: false, plan }
    dbAssert(
      fingerprint === plan.fingerprint,
      'stale_import',
      'Database or mapping changed. Preview again before importing.',
    )
    for (const p of state.properties) {
      const additions = plan.options
        .filter((o) => o.propertyId === p.id)
        .map(({ id, label, color }) => ({ id, label, color }))
      if (!additions.length) continue
      p.config = { ...p.config, options: [...(p.config.options ?? []), ...additions] }
      handle
        .update(databaseProperties)
        .set({ config: p.config })
        .where(eq(databaseProperties.id, p.id))
        .run()
    }
    let pages = new Map<string, Page>(
      handle
        .select()
        .from(workspacePages)
        .where(eq(workspacePages.workspaceId, workspaceId))
        .all()
        .map((p) => [p.id, p]),
    )
    let position =
      [...state.rows].sort((a, b) => (a.position < b.position ? -1 : 1)).at(-1)?.position ?? null
    const now = Math.max(Date.now(), ...[...pages.values()].map((p) => p.updatedAt))
    for (const incoming of plan.rows) {
      const change = createPage(
        pages,
        { workspaceId, parentId: state.pageId, kind: 'row', title: incoming.title },
        now,
      )
      const page = change.changed[0]
      pages = change.pages
      position = between(position, null)
      const row = {
        id: newBlockId(),
        pageId: page.id,
        title: page.title,
        values: incoming.values,
        position,
        createdAt: page.createdAt,
        updatedAt: page.updatedAt,
        deletedAt: null,
      }
      validateRow(row, state.properties)
      handle.insert(workspacePages).values(page).run()
      handle
        .insert(workspacePageBodies)
        .values({ pageId: page.id, blocks: [], updatedAt: now })
        .run()
      handle
        .insert(databaseRows)
        .values({ id: row.id, databaseId: id, pageId: page.id, position })
        .run()
      // Empty cells are represented by absence, not SQL NULL in the NOT NULL JSON column.
      for (const [propertyId, value] of Object.entries(row.values))
        if (value !== null)
          handle.insert(databaseValues).values({ rowId: row.id, propertyId, value }).run()
    }
    return { committed: true, plan }
  }, db)
}
export function exportStoredDatabase(
  id: string,
  workspaceId: string,
  options: { viewId?: string; format: 'csv' | 'markdown'; locale?: 'en' | 'ar'; rowIds?: string[] },
  db: LearningHubDB = getDb(),
) {
  const state = getStoredDatabase(id, workspaceId, db)
  const view = state.views.find((v) => v.id === (options.viewId ?? state.defaultViewId)) as
    DatabaseView | undefined
  dbAssert(view, 'view_not_found', 'View is unavailable')
  return options.format === 'csv'
    ? exportDatabaseCsv(
        state,
        view,
        options.locale,
        options.locale === 'ar' ? 'المجموعة' : 'Group',
        options.rowIds,
      )
    : exportDatabaseMarkdown(state, view, options.locale, options.rowIds)
}
