/**
 * Tables in documents (MTH-003): the pure parts of what a reader can do with a rendered table.
 *
 * The renderer already draws a GFM table with a scroll box and per-cell direction. What a table
 * still needs is a way out of the page: copy as text, copy as CSV, and a row-by-row view on a phone
 * where five columns do not fit. Those are decisions with rules, so they live here, and the
 * component only measures, renders and calls them.
 */

/** A table as the reader sees it: the header row first, then the body rows. */
export interface TableGrid {
  header: string[]
  rows: string[][]
}

/** Below this width a wide table offers the row-by-row view (rule 7). */
export const ROW_MODE_MAX_WIDTH = 480

/** More columns than this, on a narrow screen, is what row mode is for (rule 7). */
export const ROW_MODE_MIN_COLUMNS = 4

/** Rows or columns past these make a table large (rule 11; the same bounds as the importer). */
export const LARGE_TABLE_ROWS = 50
export const LARGE_TABLE_COLS = 12

/** True when a table of this size is marked 'large table' and skips the row-mode animation. */
export function isLargeGrid(grid: TableGrid): boolean {
  return grid.rows.length > LARGE_TABLE_ROWS || grid.header.length > LARGE_TABLE_COLS
}

/** True when a table of this shape, at this width, offers the row-by-row view. */
export function offersRowMode(columnCount: number, widthPx: number): boolean {
  return widthPx < ROW_MODE_MAX_WIDTH && columnCount >= ROW_MODE_MIN_COLUMNS
}

/** One row as `Header: value` lines, in header order (rule 7). */
export function rowAsLines(header: string[], row: string[]): string[] {
  const lines: string[] = []
  for (let index = 0; index < Math.max(header.length, row.length); index++) {
    const name = header[index]?.trim() ?? ''
    const value = row[index] ?? ''
    if (name.length === 0 && value.length === 0) continue
    lines.push(name.length > 0 ? `${name}: ${value}` : value)
  }
  return lines
}

/** The whole table as `Header: value` blocks, one per row: the row-mode view. */
export function rowsAsBlocks(grid: TableGrid): string[][] {
  return grid.rows.map((row) => rowAsLines(grid.header, row))
}

/** Copy as text: tab separated rows, one row per line (rule 8). */
export function toTabSeparated(grid: TableGrid): string {
  const line = (cells: string[]) => cells.join('\t')
  return [line(grid.header), ...grid.rows.map(line)].join('\n')
}

/**
 * One CSV cell per RFC 4180 (rule 8): a cell with a comma, a quote, a line feed or a carriage
 * return is quoted, and an inner quote is doubled. A cell that starts with `=`, `+`, `-` or `@` is
 * prefixed with an apostrophe so a spreadsheet reads it as text and never as a formula.
 */
export function csvCell(value: string): string {
  const text = value ?? ''
  const guarded = /^[=+\-@]/.test(text) ? `'${text}` : text
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded
}

/** The whole table as CSV, header row first (rule 8). */
export function toCsv(grid: TableGrid): string {
  const line = (cells: string[]) => cells.map(csvCell).join(',')
  return [line(grid.header), ...grid.rows.map(line)].join('\r\n')
}
