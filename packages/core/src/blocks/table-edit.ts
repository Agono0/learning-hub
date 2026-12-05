/**
 * Editing a Markdown (GFM) table segment in the live preview (BLK-398 to BLK-404 in the editor).
 *
 * The segment text stays the source of truth. Each edit parses the table, applies one of the
 * pure grid operations in `table.ts`, and writes the table back with its column alignment kept.
 * The header row is row 0 and always stays: deleting or moving past it is refused, because a
 * GFM table without a header row is a different construct.
 */
import {
  TABLE_LIMITS,
  deleteCol,
  deleteRow,
  insertCol,
  insertRow,
  moveCol,
  moveRow,
  setCell,
  type TableData,
} from './table'
import { parseTable, type TableAlign } from './live-preview'

export interface GfmTable {
  data: TableData
  align: TableAlign[]
}

export type TableEdit =
  | { op: 'cell'; row: number; col: number; value: string }
  | { op: 'insertRow'; at: number }
  | { op: 'insertCol'; at: number }
  | { op: 'deleteRow'; at: number }
  | { op: 'deleteCol'; at: number }
  | { op: 'moveRow'; from: number; to: number }
  | { op: 'moveCol'; from: number; to: number }
  | { op: 'align'; col: number; align: TableAlign }

/** Read a table segment. Null when the text is not a table. */
export function readGfmTable(source: string): GfmTable | null {
  const parts = parseTable(source)
  if (!parts) return null
  return {
    data: { headerRow: true, headerCol: false, cells: [parts.header, ...parts.rows] },
    align: parts.align,
  }
}

function escapeCell(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
}

const DELIM: Record<'none' | 'start' | 'center' | 'end', string> = {
  none: '---',
  start: ':---',
  center: ':---:',
  end: '---:',
}

/** Write a table back as GFM with its alignment row. */
export function writeGfmTable(table: GfmTable): string {
  const [head, ...body] = table.data.cells
  if (!head) return ''
  const line = (row: readonly string[]) => `| ${row.map(escapeCell).join(' | ')} |`
  const delim = head.map((_, c) => DELIM[table.align[c] ?? 'none'])
  return [line(head), `| ${delim.join(' | ')} |`, ...body.map(line)].join('\n')
}

function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = list.slice()
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item!)
  return next
}

/** Apply one edit. Returns the new table text, or the old text when the edit is refused or is not a table. */
export function editGfmTable(source: string, edit: TableEdit): string {
  const t = readGfmTable(source)
  if (!t) return source
  let { data, align } = t
  const cols = data.cells[0]!.length
  switch (edit.op) {
    case 'cell':
      data = setCell(data, edit.row, edit.col, edit.value)
      break
    case 'insertRow':
      // Nothing goes above the header row.
      data = insertRow(data, Math.max(1, edit.at))
      break
    case 'insertCol':
      data = insertCol(data, edit.at)
      if (data.cells[0]!.length !== cols) {
        const at = Math.min(cols, Math.max(0, edit.at))
        align = [...align.slice(0, at), null, ...align.slice(at)]
      }
      break
    case 'deleteRow':
      if (edit.at === 0) return source
      data = deleteRow(data, edit.at)
      break
    case 'deleteCol':
      data = deleteCol(data, edit.at)
      if (data.cells[0]!.length !== cols) align = align.filter((_, c) => c !== edit.at)
      break
    case 'moveRow':
      if (edit.from === 0 || edit.to === 0) return source
      data = moveRow(data, edit.from, edit.to)
      break
    case 'moveCol':
      data = moveCol(data, edit.from, edit.to)
      if (data !== t.data && edit.from !== edit.to) align = moveItem(align, edit.from, edit.to)
      break
    case 'align':
      if (edit.col < 0 || edit.col >= cols) return source
      align = align.map((a, c) => (c === edit.col ? edit.align : a))
      break
  }
  return writeGfmTable({ data, align })
}

/** The next alignment when the person cycles a column's alignment control. */
export function nextAlign(current: TableAlign): TableAlign {
  return current === null
    ? 'start'
    : current === 'start'
      ? 'center'
      : current === 'center'
        ? 'end'
        : null
}

/** Whether each structural edit is allowed for a table of this size, so a button can disable itself. */
export function tableEditLimits(source: string): {
  canAddRow: boolean
  canAddCol: boolean
  canDeleteRow: (row: number) => boolean
  canDeleteCol: boolean
} | null {
  const t = readGfmTable(source)
  if (!t) return null
  const rows = t.data.cells.length
  const cols = t.data.cells[0]!.length
  return {
    canAddRow: rows < TABLE_LIMITS.rows,
    canAddCol: cols < TABLE_LIMITS.cols,
    canDeleteRow: (row) => row > 0 && row < rows,
    canDeleteCol: cols > 1,
  }
}
