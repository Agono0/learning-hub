/**
 * Simple table model (spec 02, BLK-398 to BLK-405). A table is one block: its cells live in the
 * block's props as a rectangular grid of plain strings, so selection, undo and sync treat it as a
 * single unit and there is no per-cell history. Every function here is pure: grid in, grid out.
 * A change that would break a limit returns the grid unchanged, so the editor never has to guess.
 */

export const TABLE_LIMITS = { rows: 200, cols: 20, cell: 2000 } as const

export interface TableData {
  headerRow: boolean
  headerCol: boolean
  cells: string[][]
}

export type TableDirection = 'up' | 'down' | 'left' | 'right'

const EMPTY: TableData = { headerRow: true, headerCol: false, cells: [['', '']] }

function clampCell(value: string): string {
  return value.length > TABLE_LIMITS.cell ? value.slice(0, TABLE_LIMITS.cell) : value
}

/** A rectangular, limit-respecting copy of whatever the props hold. Never zero rows or columns. */
export function readTable(props: unknown): TableData {
  const raw = (props ?? {}) as Partial<Record<keyof TableData, unknown>>
  const rows = Array.isArray(raw.cells) ? raw.cells : []
  const grid = rows
    .slice(0, TABLE_LIMITS.rows)
    .map((row) =>
      (Array.isArray(row) ? row : [])
        .slice(0, TABLE_LIMITS.cols)
        .map((c) => clampCell(String(c ?? ''))),
    )
  const width = Math.max(1, ...grid.map((row) => row.length))
  if (grid.length === 0) return { ...EMPTY, cells: [['', '']] }
  return {
    headerRow: raw.headerRow !== false,
    headerCol: raw.headerCol === true,
    cells: grid.map((row) => [...row, ...Array.from({ length: width - row.length }, () => '')]),
  }
}

export function tableSize(table: TableData): { rows: number; cols: number } {
  return { rows: table.cells.length, cols: table.cells[0]?.length ?? 0 }
}

/** A blank table of the given size, clamped to the limits and to at least one cell. */
export function createTable(rows = 2, cols = 2): TableData {
  const r = Math.min(TABLE_LIMITS.rows, Math.max(1, Math.floor(rows)))
  const c = Math.min(TABLE_LIMITS.cols, Math.max(1, Math.floor(cols)))
  return {
    headerRow: true,
    headerCol: false,
    cells: Array.from({ length: r }, () => Array.from({ length: c }, () => '')),
  }
}

export function setCell(table: TableData, row: number, col: number, value: string): TableData {
  if (table.cells[row]?.[col] === undefined) return table
  return {
    ...table,
    cells: table.cells.map((cells, r) =>
      r === row ? cells.map((cell, c) => (c === col ? clampCell(value) : cell)) : cells,
    ),
  }
}

/** Insert an empty row so it lands at `at` (0 = above the first row). */
export function insertRow(table: TableData, at: number): TableData {
  const { rows, cols } = tableSize(table)
  if (rows >= TABLE_LIMITS.rows) return table
  const index = Math.min(rows, Math.max(0, at))
  const cells = table.cells.slice()
  cells.splice(
    index,
    0,
    Array.from({ length: cols }, () => ''),
  )
  return { ...table, cells }
}

export function insertCol(table: TableData, at: number): TableData {
  const { cols } = tableSize(table)
  if (cols >= TABLE_LIMITS.cols) return table
  const index = Math.min(cols, Math.max(0, at))
  return {
    ...table,
    cells: table.cells.map((row) => {
      const next = row.slice()
      next.splice(index, 0, '')
      return next
    }),
  }
}

/** Deleting the last row or column is refused: the table keeps one cell, never a zero-row render. */
export function deleteRow(table: TableData, at: number): TableData {
  if (table.cells.length <= 1 || at < 0 || at >= table.cells.length) return table
  return { ...table, cells: table.cells.filter((_, r) => r !== at) }
}

export function deleteCol(table: TableData, at: number): TableData {
  const { cols } = tableSize(table)
  if (cols <= 1 || at < 0 || at >= cols) return table
  return { ...table, cells: table.cells.map((row) => row.filter((_, c) => c !== at)) }
}

function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = list.slice()
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item!)
  return next
}

export function moveRow(table: TableData, from: number, to: number): TableData {
  const n = table.cells.length
  if (from < 0 || from >= n || to < 0 || to >= n || from === to) return table
  return { ...table, cells: moveItem(table.cells, from, to) }
}

export function moveCol(table: TableData, from: number, to: number): TableData {
  const { cols } = tableSize(table)
  if (from < 0 || from >= cols || to < 0 || to >= cols || from === to) return table
  return { ...table, cells: table.cells.map((row) => moveItem(row, from, to)) }
}

export function setHeaders(
  table: TableData,
  headers: Partial<Pick<TableData, 'headerRow' | 'headerCol'>>,
): TableData {
  return { ...table, ...headers }
}

/**
 * The cell a keyboard move lands on. Tab runs along the row and wraps to the next row; moving past
 * the last cell returns `'end'` so the editor can add a row (BLK-404). Arrows stay inside the grid.
 */
export function nextCell(
  table: TableData,
  at: { row: number; col: number },
  move: TableDirection | 'tab' | 'shift-tab' | 'enter',
): { row: number; col: number } | 'end' {
  const { rows, cols } = tableSize(table)
  const { row, col } = at
  switch (move) {
    case 'left':
      return { row, col: Math.max(0, col - 1) }
    case 'right':
      return { row, col: Math.min(cols - 1, col + 1) }
    case 'up':
      return { row: Math.max(0, row - 1), col }
    case 'down':
      return { row: Math.min(rows - 1, row + 1), col }
    case 'enter':
      return row + 1 < rows ? { row: row + 1, col } : 'end'
    case 'tab':
      if (col + 1 < cols) return { row, col: col + 1 }
      return row + 1 < rows ? { row: row + 1, col: 0 } : 'end'
    case 'shift-tab':
      if (col > 0) return { row, col: col - 1 }
      return row > 0 ? { row: row - 1, col: cols - 1 } : at
  }
}

/** Split pasted spreadsheet text (tab separated, or comma separated when there is no tab) into a grid. */
export function parseGrid(text: string): string[][] {
  const lines = text.replace(/\r\n?/g, '\n').replace(/\n+$/, '').split('\n')
  if (lines.length === 1 && !lines[0]!.includes('\t') && !lines[0]!.includes(',')) return []
  const sep = text.includes('\t') ? '\t' : ','
  return lines.map((line) => line.split(sep).map((cell) => cell.trim().replace(/^"(.*)"$/, '$1')))
}

/** Paste a grid with its top left at the cell. The table grows to fit, up to the limits; the rest is cut. */
export function pasteGrid(
  table: TableData,
  at: { row: number; col: number },
  grid: readonly (readonly string[])[],
): TableData {
  if (grid.length === 0) return table
  let next = table
  const wantRows = Math.min(TABLE_LIMITS.rows, at.row + grid.length)
  const wantCols = Math.min(TABLE_LIMITS.cols, at.col + Math.max(...grid.map((row) => row.length)))
  while (next.cells.length < wantRows) next = insertRow(next, next.cells.length)
  while ((next.cells[0]?.length ?? 0) < wantCols) next = insertCol(next, next.cells[0]!.length)
  grid.forEach((row, r) =>
    row.forEach((value, c) => {
      next = setCell(next, at.row + r, at.col + c, value)
    }),
  )
  return next
}

function escapeCell(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\n/g, ' ')
}

/** A GitHub style Markdown table, for copy and export. The first row doubles as the header when none is set. */
export function tableToMarkdown(table: TableData): string {
  const [head, ...body] = table.cells
  if (!head) return ''
  const line = (row: readonly string[]) => `| ${row.map(escapeCell).join(' | ')} |`
  return [line(head), `| ${head.map(() => '---').join(' | ')} |`, ...body.map(line)].join('\n')
}
