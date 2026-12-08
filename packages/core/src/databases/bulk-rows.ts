import { sha256Hex } from '../crypto-sync'
import {
  patchPage,
  trashPage,
  restorePage,
  pageDescendants,
  PageError,
  type Page,
  type PageMap,
} from '../pages/index'
import { activeProperty, dbAssert, databaseId } from './validation'
import { assertRowRoom } from './operations'
import { cellValue, propertySpec, validateCell } from './properties'
import { DatabaseError, type CellValue, type DatabaseState } from './types'

export const BULK_ROW_LIMIT = 100
export type BulkRowChange =
  | {
      kind: 'cell'
      propertyId: string
      mode: 'set' | 'clear' | 'add' | 'remove'
      value?: CellValue
    }
  | { kind: 'trash' | 'restore' }
export interface BulkRowsInput {
  rowIds: string[]
  change: BulkRowChange
}
export interface BulkRefusal {
  rowId: string
  code: string
  message: string
  /**
   * The catalog key for `message`, when the refusal is one a person reads rather than one only a
   * developer sees (`DatabaseError.messageKey`, #3391). Carried so a reader's language can win at
   * the other end; a refusal with no key leaves the field out.
   */
  messageKey?: string
}
export interface BulkRowPatch {
  rowId: string
  beforePages: Page[]
  afterPages: Page[]
  cell?: { propertyId: string; title: boolean; before: CellValue; after: CellValue }
}
export interface BulkRowsPlan {
  fingerprint: string
  succeeded: string[]
  refused: BulkRefusal[]
  patches: BulkRowPatch[]
  affectedPages: number
}
export function checkBulkIds(ids: string[]): void {
  dbAssert(
    Array.isArray(ids) && ids.length > 0 && ids.length <= BULK_ROW_LIMIT,
    'selection_limit',
    'Select from 1 to 100 rows',
  )
  ids.forEach(databaseId)
  dbAssert(
    new Set(ids).size === ids.length,
    'duplicate_selection',
    'Selected row ids must be unique',
  )
}
export function bulkCellValue(
  property: Parameters<typeof validateCell>[0],
  before: CellValue,
  change: Extract<BulkRowChange, { kind: 'cell' }>,
): CellValue {
  dbAssert(
    !propertySpec(property.type).computed,
    'computed_write',
    'Computed properties cannot be bulk edited',
  )
  let value: CellValue
  if (change.mode === 'clear')
    value = ['title', 'text', 'url', 'email'].includes(property.type) ? '' : null
  else if (change.mode === 'set') {
    dbAssert(change.value !== undefined, 'invalid_value', 'Choose a value')
    value = change.value
  } else {
    dbAssert(
      property.type === 'multi_select' && Array.isArray(change.value),
      'invalid_mode',
      'Add/remove is only supported for multi-select values',
    )
    validateCell(property, change.value)
    const prior = Array.isArray(before) ? before : []
    value =
      change.mode === 'add'
        ? [...new Set([...prior, ...change.value])]
        : prior.filter((id) => !(change.value as string[]).includes(id))
  }
  validateCell(property, value)
  if (property.type === 'title')
    dbAssert(
      typeof value === 'string' && value.length <= 4096,
      'invalid_title',
      'Page title must fit within 4096 characters',
    )
  return structuredClone(value)
}
function refusal(rowId: string, e: unknown): BulkRefusal {
  if (!(e instanceof DatabaseError || e instanceof PageError)) throw e
  const messageKey = e instanceof DatabaseError ? e.messageKey : undefined
  return { rowId, code: e.code, message: e.message, ...(messageKey ? { messageKey } : {}) }
}
/** Pure preflight: snapshot ids only, expected row failures reported, unexpected faults thrown. */
export function planBulkRows(
  state: DatabaseState,
  pages: PageMap,
  input: BulkRowsInput,
  now: number,
): BulkRowsPlan {
  checkBulkIds(input.rowIds)
  const plan: BulkRowsPlan = {
    fingerprint: '',
    succeeded: [],
    refused: [],
    patches: [],
    affectedPages: 0,
  }
  let current = new Map(pages)
  // Rule 6: the rows this batch has already brought back take places as they land, so a restore of
  // many rows is checked against the limit one row at a time instead of all at once.
  let restored = 0
  for (const rowId of input.rowIds) {
    try {
      const row = state.rows.find((r) => r.id === rowId)
      dbAssert(row, 'row_not_found', 'Selected row is unavailable in this collection')
      let changed: { pages: Map<string, Page>; changed: Page[] }, cell: BulkRowPatch['cell']
      if (input.change.kind === 'cell') {
        dbAssert(row.deletedAt === null, 'row_deleted', 'Row is in trash')
        const p = activeProperty(state, input.change.propertyId),
          before = cellValue(row, p),
          after = bulkCellValue(p, before, input.change)
        changed = patchPage(
          current,
          row.pageId,
          state.workspaceId,
          p.type === 'title' ? { title: after as string } : {},
          now,
        )
        cell = {
          propertyId: p.id,
          title: p.type === 'title',
          before: structuredClone(before),
          after,
        }
      } else if (input.change.kind === 'trash') {
        dbAssert(row.deletedAt === null, 'row_deleted', 'Row is already in trash')
        changed = trashPage(current, row.pageId, state.workspaceId, now)
      } else {
        dbAssert(row.deletedAt !== null, 'row_live', 'Row is not in trash')
        assertRowRoom(state, restored + 1)
        changed = restorePage(current, row.pageId, state.workspaceId, now)
        restored++
      }
      const beforePages = changed.changed.map((p) => structuredClone(current.get(p.id)!))
      plan.patches.push({
        rowId,
        beforePages,
        afterPages: changed.changed,
        ...(cell ? { cell } : {}),
      })
      current = changed.pages
      plan.succeeded.push(rowId)
    } catch (e) {
      plan.refused.push(refusal(rowId, e))
    }
  }
  plan.affectedPages = plan.patches.reduce((n, p) => n + p.afterPages.length, 0)
  // Excludes execution time: a later identical preview has the same confirmation token.
  plan.fingerprint = sha256Hex(
    JSON.stringify({
      state,
      pages: [...pages],
      input,
      succeeded: plan.succeeded,
      refused: plan.refused,
    }),
  )
  return plan
}
function pageEqual(a: Page | undefined, b: Page): boolean {
  if (!a) return false
  return Object.keys(b).every(
    (key) => JSON.stringify(a[key as keyof Page]) === JSON.stringify(b[key as keyof Page]),
  )
}
/** Undo compares post-state per affected row/subtree before reversing, never overwrites later edits. */
export function planBulkUndo(
  state: DatabaseState,
  pages: PageMap,
  receipt: { input: BulkRowsInput; patches: BulkRowPatch[] },
  now: number,
): BulkRowsPlan {
  const plan: BulkRowsPlan = {
    fingerprint: '',
    succeeded: [],
    refused: [],
    patches: [],
    affectedPages: 0,
  }
  let current = new Map(pages)
  let restored = 0
  for (const patch of [...receipt.patches].reverse()) {
    try {
      dbAssert(
        patch.afterPages.every((p) => pageEqual(current.get(p.id), p)),
        'undo_conflict',
        'Row or descendant changed after the bulk action',
      )
      const row = state.rows.find((r) => r.id === patch.rowId)
      dbAssert(row, 'row_not_found', 'Row is unavailable')
      let changed: { pages: Map<string, Page>; changed: Page[] }, cell: BulkRowPatch['cell']
      if (patch.cell) {
        const p = activeProperty(state, patch.cell.propertyId)
        dbAssert(
          JSON.stringify(cellValue(row, p)) === JSON.stringify(patch.cell.after),
          'undo_conflict',
          'Cell changed after the bulk action',
        )
        validateCell(p, patch.cell.before)
        changed = patchPage(
          current,
          row.pageId,
          state.workspaceId,
          p.type === 'title' ? { title: patch.cell.before as string } : {},
          now,
        )
        cell = {
          propertyId: p.id,
          title: p.type === 'title',
          before: patch.cell.after,
          after: patch.cell.before,
        }
      } else {
        const descendants = pageDescendants(current, row.pageId, state.workspaceId)
        if (receipt.input.change.kind === 'restore')
          dbAssert(
            descendants.every(
              (p) => patch.afterPages.some((after) => after.id === p.id) || p.deletedAt !== null,
            ),
            'undo_conflict',
            'A new descendant would be affected by undo',
          )
        if (receipt.input.change.kind === 'trash') {
          // Undoing a trash brings rows back, so rule 6's re-check applies here too.
          assertRowRoom(state, restored + 1)
          changed = restorePage(current, row.pageId, state.workspaceId, now)
          restored++
        } else {
          changed = trashPage(current, row.pageId, state.workspaceId, now)
        }
      }
      plan.patches.push({
        rowId: row.id,
        beforePages: changed.changed.map((p) => current.get(p.id)!),
        afterPages: changed.changed,
        ...(cell ? { cell } : {}),
      })
      plan.succeeded.push(row.id)
      current = changed.pages
    } catch (e) {
      plan.refused.push(refusal(patch.rowId, e))
    }
  }
  plan.affectedPages = plan.patches.reduce((n, p) => n + p.afterPages.length, 0)
  return plan
}
