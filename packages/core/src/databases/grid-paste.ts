/**
 * DBS-228 multi-cell paste and fill, as pure planning. The browser sends the
 * visible row ids (from the anchor row downward) and visible property ids
 * (from the anchor column rightward); this module decides which cell gets
 * which value. Nothing here reads or writes storage, so the same plan can be
 * previewed, confirmed and committed.
 *
 * Rules (spec DBS-228):
 * - Paste coerces every cell with the CSV import parsers, so a pasted "1,5"
 *   or an Arabic-Indic digit means the same thing as in an import (DBS-170,
 *   DBS-174, DBS-181).
 * - A cell that fails coercion is reported with the same issue shape as the
 *   import report and left unchanged. Valid cells still commit, and a cell is
 *   never half written.
 * - More pasted rows than exist append rows. More pasted columns than visible
 *   properties refuse the whole paste: no property is created from a paste.
 * - Fill copies the anchor value down or across. Numbers can fill as a series
 *   that goes up by one each step.
 * - More than 1000 cells need the caller to confirm the count first.
 */
import { sha256Hex } from '../crypto-sync'
import { parseDatabaseDelimited } from './csv-import'
import { parseImportCell, DEFAULT_IMPORT_LOCALE, type ImportLocale } from './import-parse'
import type { DatabaseImportIssue, ImportReason } from './import-report'
import { cellValue, propertySpec, validateCell } from './properties'
import { activeProperty, dbAssert } from './validation'
import { DatabaseError, type CellValue, type DatabaseState } from './types'

/** One request may touch at most this many cells. */
export const GRID_CELL_LIMIT = 10000
/**
 * A paste appends at most this many rows. Each new row creates a page, so a
 * bigger paste belongs in the file importer, which is built for volume.
 */
export const GRID_NEW_ROW_LIMIT = 200
/** Above this many cells the caller must confirm with the count. */
export const GRID_CONFIRM_CELLS = 1000

export type GridWriteInput =
  | { op: 'paste'; text: string; rowIds: string[]; propertyIds: string[]; locale?: ImportLocale }
  | {
      op: 'fill'
      /** `down` copies the first row's cells into the rest; `right` copies the first property's. */
      direction: 'down' | 'right'
      rowIds: string[]
      propertyIds: string[]
      /** Numbers go up by one per step instead of repeating. */
      series?: boolean
    }

export interface GridWrite {
  /** Existing row, or null for a row this write appends (see `newRow`). */
  rowId: string | null
  /** Index into the appended rows when `rowId` is null. */
  newRow: number | null
  propertyId: string
  before: CellValue
  value: CellValue
}
export interface GridPlan {
  writes: GridWrite[]
  /** Rows to append, in order. */
  newRows: number
  issues: DatabaseImportIssue[]
  /** Cells the request covers, valid or not. */
  cellCount: number
  needsConfirm: boolean
  fingerprint: string
}

function reasonOf(e: unknown): ImportReason {
  const code = e instanceof DatabaseError ? e.code : 'invalid_value'
  return (
    ['bad_date', 'bad_number', 'bad_checkbox', 'unknown_option_policy', 'too_long'].includes(code)
      ? code
      : 'invalid_value'
  ) as ImportReason
}

function checkTargets(state: DatabaseState, input: GridWriteInput) {
  dbAssert(
    Array.isArray(input.rowIds) && input.rowIds.length > 0,
    'grid_empty',
    'Choose a cell to start from',
  )
  dbAssert(
    Array.isArray(input.propertyIds) && input.propertyIds.length > 0,
    'grid_empty',
    'Choose a cell to start from',
  )
  for (const id of input.rowIds) {
    const row = state.rows.find((r) => r.id === id)
    dbAssert(row && row.deletedAt === null, 'row_not_found', 'A target row is unavailable')
  }
  for (const id of input.propertyIds) activeProperty(state, id)
}

export function planGridWrite(state: DatabaseState, input: GridWriteInput): GridPlan {
  checkTargets(state, input)
  const plan: GridPlan = {
    writes: [],
    newRows: 0,
    issues: [],
    cellCount: 0,
    needsConfirm: false,
    fingerprint: '',
  }
  const rowOf = (id: string) => state.rows.find((r) => r.id === id)!
  const push = (
    rowIndex: number,
    propertyId: string,
    value: CellValue,
    issueRaw?: { raw: string; reason: ImportReason; column: number },
  ) => {
    if (issueRaw) {
      plan.issues.push({
        row: rowIndex + 1,
        column: issueRaw.column,
        raw: issueRaw.raw,
        propertyId,
        reason: issueRaw.reason,
      })
      return
    }
    const rowId = input.rowIds[rowIndex] ?? null
    const p = state.properties.find((x) => x.id === propertyId)!
    plan.writes.push({
      rowId,
      newRow: rowId === null ? rowIndex - input.rowIds.length : null,
      propertyId,
      before: rowId === null ? null : structuredClone(cellValue(rowOf(rowId), p)),
      value,
    })
  }

  if (input.op === 'paste') {
    const locale = input.locale ?? DEFAULT_IMPORT_LOCALE
    // A trailing newline from a spreadsheet copy is not an extra empty row.
    const text = input.text.replace(/\r?\n$/, '')
    const parsed = parseDatabaseDelimited(text, { delimiter: '\t', header: false })
    // header:false keeps every record as data; the generated header is not a row.
    const grid = parsed.rows.map((r) => r.cells)
    const width = Math.max(...grid.map((r) => r.length))
    dbAssert(
      width <= input.propertyIds.length,
      'add_property_first',
      'The paste is wider than the visible properties. Add the property first',
    )
    plan.cellCount = grid.length * width
    dbAssert(plan.cellCount <= GRID_CELL_LIMIT, 'grid_limit', 'Paste at most 10000 cells at once')
    plan.newRows = Math.max(0, grid.length - input.rowIds.length)
    dbAssert(
      plan.newRows <= GRID_NEW_ROW_LIMIT,
      'grid_new_rows',
      'Paste at most 200 new rows at once. Import a file for more',
    )
    grid.forEach((cells, r) => {
      for (let c = 0; c < width; c++) {
        const raw = cells[c] ?? ''
        const p = state.properties.find((x) => x.id === input.propertyIds[c])!
        if (propertySpec(p.type).computed) {
          push(r, p.id, null, { raw, reason: 'invalid_value', column: c + 1 })
          continue
        }
        try {
          push(r, p.id, parseImportCell(raw, p, locale))
        } catch (e) {
          push(r, p.id, null, { raw, reason: reasonOf(e), column: c + 1 })
        }
      }
    })
  } else {
    const down = input.direction === 'down'
    const steps = down ? input.rowIds.length : input.propertyIds.length
    dbAssert(steps >= 2, 'grid_empty', 'Drag the fill handle over at least one more cell')
    const lanes = down ? input.propertyIds : input.rowIds
    plan.cellCount = (steps - 1) * lanes.length
    dbAssert(plan.cellCount <= GRID_CELL_LIMIT, 'grid_limit', 'Fill at most 10000 cells at once')
    // A lane is one column when filling down, one row when filling across.
    lanes.forEach((_, lane) => {
      const sourceRow = rowOf(down ? input.rowIds[0] : input.rowIds[lane])
      const sourceProp = state.properties.find(
        (x) => x.id === (down ? input.propertyIds[lane] : input.propertyIds[0]),
      )!
      const base = cellValue(sourceRow, sourceProp)
      for (let step = 1; step < steps; step++) {
        const rowIndex = down ? step : lane
        const prop = state.properties.find(
          (x) => x.id === (down ? input.propertyIds[lane] : input.propertyIds[step]),
        )!
        const column = (down ? lane : step) + 1
        const fail = () =>
          push(rowIndex, prop.id, null, {
            raw: String(base ?? ''),
            reason: 'invalid_value',
            column,
          })
        if (propertySpec(prop.type).computed) {
          fail()
          continue
        }
        let value: CellValue = structuredClone(base)
        if (input.series && prop.type === 'number' && typeof base === 'number') value = base + step
        try {
          validateCell(prop, value)
          push(rowIndex, prop.id, value)
        } catch {
          fail()
        }
      }
    })
  }
  plan.needsConfirm = plan.cellCount > GRID_CONFIRM_CELLS
  plan.fingerprint = sha256Hex(
    JSON.stringify({
      rows: state.rows.map((r) => [r.id, r.updatedAt, r.deletedAt]),
      input,
      writes: plan.writes,
      newRows: plan.newRows,
    }),
  )
  return plan
}
