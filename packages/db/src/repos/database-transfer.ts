import { eq } from 'drizzle-orm'
import {
  defaultRegistry,
  newBlockId,
  parseBlock,
  serializeBlock,
} from '@learning-hub/core/blocks/index'
import { between } from '@learning-hub/core/blocks/order'
import { createPage, type Page } from '@learning-hub/core/pages/index'
import {
  planDatabaseImport,
  parseDatabaseDelimited,
  type DatabaseImportInput,
} from '@learning-hub/core/databases/csv-import'
import { exportDatabaseCsv } from '@learning-hub/core/databases/csv-export'
import { exportDatabaseMarkdown } from '@learning-hub/core/databases/markdown-export'
import {
  dbAssert,
  exportDatabaseJson,
  planTransfer,
  validateProperty,
  validateRow,
  validateView,
  type DatabaseView,
  type TransferDoc,
} from '@learning-hub/core/databases/index'
import { getDb, type LearningHubDB } from '../client'
import { readStoredPageBlocks } from './page-body'
import { withTransaction } from '../transaction'
import {
  workspacePages,
  workspacePageBodies,
  databaseRows,
  databaseValues,
  databaseProperties,
  databaseViews,
} from '../schema'
import { getStoredDatabase, assertDatabaseEditable, createStoredDatabase } from './databases'
import { recordExportAudit, recordImportRun } from './database-import-runs'
import { rememberImportMapping } from './database-import-mappings'
import { invalidatePageBlocks } from './blocks'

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
    const createdRowIds: string[] = []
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
      createdRowIds.push(row.id)
      handle.insert(workspacePages).values(page).run()
      handle
        .insert(workspacePageBodies)
        .values({ pageId: page.id, blocks: [], updatedAt: now })
        .run()
      invalidatePageBlocks(handle, page.id)
      handle
        .insert(databaseRows)
        .values({ id: row.id, databaseId: id, pageId: page.id, position })
        .run()
      // Empty cells are represented by absence, not SQL NULL in the NOT NULL JSON column.
      for (const [propertyId, value] of Object.entries(row.values))
        if (value !== null)
          handle.insert(databaseValues).values({ rowId: row.id, propertyId, value }).run()
    }
    const runId = recordImportRun(handle, {
      databaseId: id,
      workspaceId,
      source: 'csv',
      createdDatabase: false,
      rowIds: createdRowIds,
      propertyIds: [],
      options: plan.options.map((o) => ({ propertyId: o.propertyId, optionId: o.id })),
      stamp: now,
    })
    // DBS-312: remember this mapping for the next import with the same columns.
    rememberImportMapping(
      handle,
      state,
      parseDatabaseDelimited(input.source, input).header,
      input.mapping,
      now,
    )
    return { committed: true, plan, runId }
  }, db)
}
export function exportStoredDatabase(
  id: string,
  workspaceId: string,
  options: {
    viewId?: string
    format: 'csv' | 'markdown' | 'json'
    locale?: 'en' | 'ar'
    rowIds?: string[]
  },
  db: LearningHubDB = getDb(),
) {
  const state = getStoredDatabase(id, workspaceId, db)
  // JSON is the whole database (every property, view and row), so it ignores the view and row filters.
  const live = state.rows.filter((r) => r.deletedAt === null).length
  const audit = (rowCount: number) =>
    recordExportAudit({ databaseId: id, workspaceId, format: options.format, rowCount }, db)
  if (options.format === 'json') {
    audit(live)
    // Row bodies travel inline (DBS-172 rule 5): read each live row page's stored blocks through
    // the one body reader, so a row page edited in the block editor exports what it now holds and
    // not the copy it had before its first edit.
    const pageIds = state.rows.filter((r) => r.deletedAt === null).map((r) => r.pageId)
    const bodies = new Map<string, readonly unknown[]>()
    for (const pageId of pageIds)
      bodies.set(pageId, readStoredPageBlocks(db, pageId).map(serializeBlock))
    return exportDatabaseJson(state, bodies)
  }
  const view = state.views.find((v) => v.id === (options.viewId ?? state.defaultViewId)) as
    DatabaseView | undefined
  dbAssert(view, 'view_not_found', 'View is unavailable')
  // Audit counts the rows asked for; a view filter can export fewer than the database holds.
  audit(options.rowIds?.length ?? live)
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

/**
 * Create a whole new database from a parsed transfer document (JSON file or
 * Trello board). One transaction: either the database, its properties, views
 * and every row exist, or nothing does. The existing-database importer above
 * only appends; this one never touches an existing database.
 */
export function importTransferDocument(
  workspaceId: string,
  doc: TransferDoc,
  source: 'json' | 'trello' = 'json',
  db: LearningHubDB = getDb(),
) {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const plan = planTransfer(doc, newBlockId)
    const created = createStoredDatabase({ workspaceId, title: plan.title }, handle)
    // The new database starts with one title property and one view. Reuse both
    // so the stored defaults stay valid, and point the plan at their ids.
    const titleStored = created.properties[0]
    const titlePlan = plan.properties.find((p) => p.type === 'title')!
    const rename = (text: string) => text.replaceAll(titlePlan.id, titleStored.id)
    const defaultView = created.views[0]
    const views = plan.views.map((v, i) => ({
      ...v,
      id: i === 0 ? defaultView.id : v.id,
      config: JSON.parse(rename(JSON.stringify(v.config))),
    }))
    handle
      .update(databaseProperties)
      .set({ name: titlePlan.name })
      .where(eq(databaseProperties.id, titleStored.id))
      .run()
    const properties = plan.properties.map((p) =>
      p.id === titlePlan.id ? { ...titleStored, name: titlePlan.name } : p,
    )
    for (const p of properties) {
      validateProperty(p)
      if (p.id !== titleStored.id)
        handle
          .insert(databaseProperties)
          .values({ ...p, databaseId: created.id })
          .run()
    }
    const draft = { ...created, properties, views }
    for (const v of views) {
      validateView(draft, v)
      if (v.id === defaultView.id)
        handle
          .update(databaseViews)
          .set({ name: v.name, layout: v.layout, config: v.config })
          .where(eq(databaseViews.id, v.id))
          .run()
      else
        handle
          .insert(databaseViews)
          .values({ ...v, databaseId: created.id })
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
    let position: string | null = null
    const createdRowIds: string[] = []
    const now = Math.max(Date.now(), ...[...pages.values()].map((p) => p.updatedAt))
    for (const incoming of plan.rows) {
      const change = createPage(
        pages,
        { workspaceId, parentId: created.pageId, kind: 'row', title: incoming.title },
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
      validateRow(row, properties)
      createdRowIds.push(row.id)
      handle.insert(workspacePages).values(page).run()
      handle
        .insert(workspacePageBodies)
        .values({ pageId: page.id, blocks: bodyBlocks(incoming.body, page.id), updatedAt: now })
        .run()
      invalidatePageBlocks(handle, page.id)
      handle
        .insert(databaseRows)
        .values({ id: row.id, databaseId: created.id, pageId: page.id, position })
        .run()
      for (const [propertyId, value] of Object.entries(row.values))
        if (value !== null)
          handle.insert(databaseValues).values({ rowId: row.id, propertyId, value }).run()
    }
    const runId = recordImportRun(handle, {
      databaseId: created.id,
      workspaceId,
      source,
      createdDatabase: true,
      rowIds: createdRowIds,
      propertyIds: properties.filter((p) => p.id !== titleStored.id).map((p) => p.id),
      options: [],
      stamp: now,
    })
    return {
      runId,
      databaseId: created.id,
      pageId: created.pageId,
      rows: plan.rows.length,
      properties: properties.length,
      views: views.length,
      warnings: plan.warnings,
    }
  }, db)
}

/**
 * A row body from a transfer file, re-read through the block registry so an
 * unknown block type survives as an "unsupported" block instead of breaking the
 * page, and stamped with the new row page id. Block ids are kept: they only
 * need to be unique inside one page body.
 */
function bodyBlocks(body: Record<string, unknown>[] | undefined, pageId: string): unknown[] {
  return (body ?? []).map((raw) =>
    serializeBlock(parseBlock(defaultRegistry, { ...raw, pageId }, pageId)),
  )
}
