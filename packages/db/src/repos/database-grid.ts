/**
 * DBS-228 storage side of multi-cell paste and fill. One call is one undo step
 * however many cells it touched: the whole plan commits in a single
 * transaction and leaves one receipt, and undo refuses unless every cell still
 * holds the value this call wrote (it never overwrites a later edit).
 */
import { and, eq } from 'drizzle-orm'
import { newBlockId } from '@learning-hub/core/blocks/index'
import {
  addRow,
  setCell,
  setRowDeleted,
  planGridWrite,
  assertRowUnique,
  dbAssert,
  cellValue,
  type CellValue,
  type DatabaseState,
  type GridPlan,
  type GridWriteInput,
} from '@learning-hub/core/databases/index'
import { getDb, type LearningHubDB } from '../client'
import { databaseRows, databaseValues } from '../schema'
import { withTransaction } from '../transaction'
import { createStoredPage, updateStoredPage, changeStoredPageTree } from './pages'
import { getStoredDatabase, assertDatabaseEditable } from './databases'

interface Receipt {
  databaseId: string
  workspaceId: string
  /** Every cell written, with the value to put back. */
  cells: { rowId: string; propertyId: string; before: CellValue; after: CellValue }[]
  createdRowIds: string[]
  expiresAt: number
  db: LearningHubDB
}
// Local process only, like bulk undo: a restart drops undo, trash stays recoverable.
const receipts = new Map<string, Receipt>()
function prune(now: number) {
  for (const [id, r] of receipts) if (r.expiresAt <= now) receipts.delete(id)
  while (receipts.size > 200) receipts.delete(receipts.keys().next().value!)
}

function writeCell(
  handle: LearningHubDB,
  state: DatabaseState,
  rowId: string,
  propertyId: string,
  value: CellValue,
) {
  if (state.properties.find((p) => p.id === propertyId)?.type === 'title') return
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

export function gridWriteStored(
  id: string,
  workspaceId: string,
  input: GridWriteInput,
  options: { fingerprint?: string; confirmCells?: number } = {},
  db: LearningHubDB = getDb(),
) {
  const result = withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    let state = getStoredDatabase(id, workspaceId, handle)
    assertDatabaseEditable(state, handle)
    const plan: GridPlan = planGridWrite(state, input)
    if (options.fingerprint === undefined)
      return { committed: false, plan, undoToken: null as string | null, receipt: null }
    dbAssert(
      plan.fingerprint === options.fingerprint,
      'stale_grid',
      'Rows or settings changed. Try again.',
    )
    dbAssert(
      !plan.needsConfirm || options.confirmCells === plan.cellCount,
      'confirm_required',
      `Confirm the ${plan.cellCount} cells first`,
    )
    const now = Math.max(Date.now(), ...state.rows.map((r) => r.updatedAt))
    // Appended rows first, so writes can address them by index.
    const created: string[] = []
    for (let i = 0; i < plan.newRows; i++) {
      const page = createStoredPage(
        { workspaceId, parentId: state.pageId, kind: 'row', title: '' },
        handle,
      )
      const rowId = newBlockId()
      state = addRow(
        state,
        { id: rowId, pageId: page.id, title: '' },
        Math.max(now, page.createdAt),
      )
      const row = state.rows.find((r) => r.id === rowId)!
      handle
        .insert(databaseRows)
        .values({ id: row.id, databaseId: id, pageId: row.pageId, position: row.position })
        .run()
      created.push(rowId)
    }
    // New rows carry their page's creation time, which may be later than `now`.
    const writeTime = Math.max(now, ...state.rows.map((r) => r.updatedAt))
    const cells: Receipt['cells'] = []
    const touched = new Set<string>()
    for (const w of plan.writes) {
      const rowId = w.rowId ?? created[w.newRow!]
      state = setCell(state, rowId, w.propertyId, w.value, writeTime)
      writeCell(handle, state, rowId, w.propertyId, w.value)
      touched.add(rowId)
      cells.push({ rowId, propertyId: w.propertyId, before: w.before, after: w.value })
    }
    // A batched write is no draft surface: it commits, so a duplicate on a unique property is
    // refused here, per touched row, against the rows as they stand at the end of this
    // transaction. Throwing rolls the whole plan back, so a refused paste writes nothing.
    for (const rowId of touched)
      assertRowUnique(
        state.properties,
        state.rows,
        state.rows.find((r) => r.id === rowId)!,
      )
    // The page layer checks row and ancestor locks, and carries titles.
    for (const rowId of touched) {
      const row = state.rows.find((r) => r.id === rowId)!
      const title = plan.writes.some(
        (w) =>
          (w.rowId ?? created[w.newRow!]) === rowId &&
          state.properties.find((p) => p.id === w.propertyId)?.type === 'title',
      )
      updateStoredPage(row.pageId, workspaceId, title ? { title: row.title } : {}, handle)
    }
    const token = cells.length || created.length ? newBlockId() : null
    return {
      committed: true,
      plan,
      undoToken: token,
      receipt: token ? { cells, created } : null,
    }
  }, db)
  if (result.undoToken && result.receipt) {
    prune(Date.now())
    receipts.set(result.undoToken, {
      databaseId: id,
      workspaceId,
      cells: structuredClone(result.receipt.cells),
      createdRowIds: [...result.receipt.created],
      expiresAt: Date.now() + 7 * 86400000,
      db,
    })
  }
  return { committed: result.committed, plan: result.plan, undoToken: result.undoToken }
}

export function undoGridWriteStored(
  id: string,
  workspaceId: string,
  token: string,
  db: LearningHubDB = getDb(),
) {
  prune(Date.now())
  const receipt = receipts.get(token)
  dbAssert(
    receipt &&
      receipt.databaseId === id &&
      receipt.workspaceId === workspaceId &&
      receipt.db === db,
    'undo_unavailable',
    'Undo is unavailable after restart, expiry or a different collection',
  )
  withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    let state = getStoredDatabase(id, workspaceId, handle)
    assertDatabaseEditable(state, handle)
    for (const c of receipt.cells) {
      const row = state.rows.find((r) => r.id === c.rowId)
      const p = state.properties.find((x) => x.id === c.propertyId)
      dbAssert(
        row &&
          p &&
          row.deletedAt === null &&
          JSON.stringify(cellValue(row, p)) === JSON.stringify(c.after),
        'undo_conflict',
        'A cell changed after the paste or fill',
      )
    }
    const now = Math.max(Date.now(), ...state.rows.map((r) => r.updatedAt))
    for (const c of [...receipt.cells].reverse()) {
      // Appended rows are trashed whole below; their cells have nothing to restore.
      if (receipt.createdRowIds.includes(c.rowId)) continue
      const row = state.rows.find((r) => r.id === c.rowId)!
      state = setCell(state, c.rowId, c.propertyId, c.before, now)
      writeCell(handle, state, c.rowId, c.propertyId, c.before)
      const p = state.properties.find((x) => x.id === c.propertyId)!
      updateStoredPage(
        row.pageId,
        workspaceId,
        p.type === 'title' ? { title: c.before as string } : {},
        handle,
      )
    }
    for (const rowId of receipt.createdRowIds) {
      state = setRowDeleted(state, rowId, true, now)
      const row = state.rows.find((r) => r.id === rowId)!
      changeStoredPageTree(row.pageId, workspaceId, { kind: 'trash' }, handle)
    }
  }, db)
  receipts.delete(token)
  return { committed: true, undoToken: null }
}
