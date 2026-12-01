/**
 * Read-only table parsing (VTB-310 rule 2): up to 12 columns and 200 rows. A cell is
 * text between `|` characters; the first row is the header when the widget says so.
 */
export const TABLE_LIMITS = { columns: 12, rows: 200 } as const

export interface ParsedTable {
  header: string[] | null
  rows: string[][]
  /** True when the source had more rows or columns than the limits allow. */
  truncated: boolean
}

export function parseTable(text: string, hasHeader: boolean): ParsedTable {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
  let truncated = false
  if (lines.length > TABLE_LIMITS.rows) truncated = true
  const cells = lines.slice(0, TABLE_LIMITS.rows).map((line) => {
    const parts = line.split('|').map((c) => c.trim())
    if (parts.length > TABLE_LIMITS.columns) truncated = true
    return parts.slice(0, TABLE_LIMITS.columns)
  })
  const header = hasHeader ? (cells[0] ?? null) : null
  const rows = hasHeader ? cells.slice(1) : cells
  return { header, rows, truncated }
}
