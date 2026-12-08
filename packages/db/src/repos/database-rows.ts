import { and, eq } from 'drizzle-orm'
import { newBlockId } from '@learning-hub/core/blocks/index'
import {
  addRow,
  setCell,
  setRowDeleted,
  queryDatabase,
  isIdProperty,
  nextAutoNumber,
  assertRowValid,
  type WriteSurface,
  type ViewConfig,
  dbAssert,
  type CellValue,
} from '@learning-hub/core/databases/index'
import { getDb, type LearningHubDB } from '../client'
import { databaseRows, databaseValues, dbAutoCounters } from '../schema'
import { withTransaction } from '../transaction'
import { createStoredPage, updateStoredPage, changeStoredPageTree } from './pages'
import { getStoredDatabase, assertDatabaseEditable, assertRowEditAllowed } from './databases'

export function queryStoredDatabase(
  id: string,
  workspaceId: string,
  options: {
    viewId?: string
    locale?: string
    offset?: number
    limit?: number
    search?: string
  } = {},
  db: LearningHubDB = getDb(),
) {
  const state = getStoredDatabase(id, workspaceId, db)
  const view = state.views.find((v) => v.id === (options.viewId ?? state.defaultViewId))
  dbAssert(view, 'view_not_found', 'View is unavailable')
  return queryDatabase(state, view, options)
}
/**
 * Which database owns a row id. A rule's `update_row` action names only the row (the row is
 * what the trigger produced), so the executor resolves its database before it can check the
 * workspace and write the cell. Returns null when no row has that id.
 */
export function databaseIdOfRow(rowId: string, db: LearningHubDB = getDb()): string | null {
  const row = db.select().from(databaseRows).where(eq(databaseRows.id, rowId)).get()
  return row?.databaseId ?? null
}

export function createStoredDatabaseRow(
  id: string,
  workspaceId: string,
  input: {
    title?: string
    values?: Record<string, CellValue>
    markdown?: string
    /** The grid drafts and may save an incomplete row; forms and the API commit (DBS-464 rule 1). */
    surface?: WriteSurface
    /**
     * The form that created this row (DBS-298). It rides on the row page's json `properties` bag,
     * which no database code reads, so the channel marker costs no column and no migration.
     */
    viaForm?: string
  },
  db: LearningHubDB = getDb(),
) {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const state = getStoredDatabase(id, workspaceId, handle)
    assertDatabaseEditable(state, handle)
    assertRowEditAllowed(id, workspaceId, 'add_row', handle)
    const page = createStoredPage(
      {
        workspaceId,
        parentId: state.pageId,
        kind: 'row',
        title: input.title ?? '',
        markdown: input.markdown,
        properties: input.viaForm ? { viaForm: input.viaForm } : undefined,
      },
      handle,
    )
    const rowId = newBlockId()
    // Auto-number and unique-id cells are assigned here, inside the transaction, so a failed
    // insert never consumes a number (DBS-191 rule 2) and a deleted row keeps its number (rule 3).
    // A client-supplied value for these types is ignored, never trusted.
    const values = { ...input.values }
    for (const property of state.properties) {
      if (property.deletedAt !== null || !isIdProperty(property.type)) continue
      const counter = handle
        .select()
        .from(dbAutoCounters)
        .where(eq(dbAutoCounters.databaseId, id))
        .get()
      const value = nextAutoNumber(counter?.lastValue ?? 0)
      values[property.id] = value
      handle
        .insert(dbAutoCounters)
        .values({ databaseId: id, lastValue: value })
        .onConflictDoUpdate({ target: dbAutoCounters.databaseId, set: { lastValue: value } })
        .run()
    }
    const after = addRow(
      state,
      { id: rowId, pageId: page.id, title: page.title, values },
      page.createdAt,
    )
    const row = after.rows.find((r) => r.id === rowId)!
    // Required cells and per-property rules are a policy at the edge: a draft surface saves the
    // row and the grid marks it incomplete, a commit surface refuses it inside the transaction.
    assertRowValid(state.properties, row, input.surface ?? 'draft', after.rows)
    handle
      .insert(databaseRows)
      .values({ id: row.id, databaseId: id, pageId: row.pageId, position: row.position })
      .run()
    // The NOT NULL JSON column uses absent rows for empty cells, not SQL NULL.
    for (const [propertyId, value] of Object.entries(row.values))
      if (value !== null) handle.insert(databaseValues).values({ rowId, propertyId, value }).run()
    return row
  }, db)
}
export function updateStoredDatabaseCell(
  id: string,
  workspaceId: string,
  rowId: string,
  propertyId: string,
  value: CellValue,
  db: LearningHubDB = getDb(),
  surface: WriteSurface = 'draft',
) {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const state = getStoredDatabase(id, workspaceId, handle)
    assertDatabaseEditable(state, handle)
    assertRowEditAllowed(id, workspaceId, 'edit_cell', handle)
    const after = setCell(state, rowId, propertyId, value, Date.now())
    const row = after.rows.find((r) => r.id === rowId)!
    // The same edge policy row creation runs: a commit surface refuses a cell edit that empties a
    // required property or duplicates a value in a unique one, inside the transaction; a draft
    // surface saves the row and the grid marks it incomplete (DBS-464, DBS-465).
    assertRowValid(state.properties, row, surface, after.rows)
    // The page layer checks both row and ancestor locks before any value write.
    updateStoredPage(
      row.pageId,
      workspaceId,
      state.properties.find((p) => p.id === propertyId)?.type === 'title'
        ? { title: row.title }
        : {},
      handle,
    )
    if (state.properties.find((p) => p.id === propertyId)?.type !== 'title') {
      if (value === null)
        handle
          .delete(databaseValues)
          .where(and(eq(databaseValues.rowId, rowId), eq(databaseValues.propertyId, propertyId)))
          .run()
      else
        handle
          .insert(databaseValues)
          .values({ rowId, propertyId, value })
          .onConflictDoUpdate({
            target: [databaseValues.rowId, databaseValues.propertyId],
            set: { value },
          })
          .run()
    }
    return getStoredDatabase(id, workspaceId, handle).rows.find((r) => r.id === rowId)!
  }, db)
}
export function deleteStoredDatabaseRow(
  id: string,
  workspaceId: string,
  rowId: string,
  deleted: boolean,
  db: LearningHubDB = getDb(),
) {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const state = getStoredDatabase(id, workspaceId, handle)
    assertDatabaseEditable(state, handle)
    assertRowEditAllowed(id, workspaceId, deleted ? 'delete_row' : 'restore_row', handle)
    const after = setRowDeleted(state, rowId, deleted, Date.now())
    const row = after.rows.find((r) => r.id === rowId)!
    // Page tree operations preserve the operation-scoped trash/restore semantics.
    changeStoredPageTree(row.pageId, workspaceId, { kind: deleted ? 'trash' : 'restore' }, handle)
    return getStoredDatabase(id, workspaceId, handle).rows.find((r) => r.id === rowId)!
  }, db)
}

/** A temporary view query is read-only and never writes the stored view configuration. */
export function queryStoredDatabaseDraft(
  id: string,
  workspaceId: string,
  viewId: string,
  config: ViewConfig,
  options: { locale?: string; offset?: number; limit?: number; search?: string } = {},
  db: LearningHubDB = getDb(),
) {
  const state = getStoredDatabase(id, workspaceId, db)
  const view = state.views.find((v) => v.id === viewId)
  dbAssert(view, 'view_not_found', 'View is unavailable')
  return queryDatabase(state, { ...view, config }, options)
}
