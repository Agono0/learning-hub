/**
 * DBS-305 paste analysis. A range copied from a spreadsheet arrives as tab
 * separated text. This reads it the same way the CSV importer does (tab
 * delimiter) and tells the caller which path to take: the compact mapping flow,
 * or, above the limit, a downloadable CSV for the file importer.
 */
export const PASTE_ROW_LIMIT = 1000

export interface PasteAnalysis {
  /** True when the text looks like a spreadsheet range (tabs, or several lines). */
  isTable: boolean
  delimiter: '\t'
  rows: number
  columns: number
  /** Above the limit the paste is offered as a CSV file instead of importing in place. */
  tooLarge: boolean
  /** The pasted range re-encoded as RFC 4180 CSV with a BOM, for the file path. */
  csv: string
}

function splitRows(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"'
        i++
      } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"' && cell === '') quoted = true
    else if (c === '\t') {
      row.push(cell)
      cell = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += c
  }
  if (cell !== '' || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows
}

const csvCell = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v)

export function analyzePaste(text: string): PasteAnalysis {
  const rows = splitRows(text.replace(/^\uFEFF/, ''))
  const columns = rows.reduce((n, r) => Math.max(n, r.length), 0)
  const tooLarge = rows.length > PASTE_ROW_LIMIT
  return {
    isTable: columns > 1 || rows.length > 1,
    delimiter: '\t',
    rows: rows.length,
    columns,
    tooLarge,
    // Only built when it will be used, so a 1,000-row paste stays cheap.
    csv: tooLarge ? '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n' : '',
  }
}
