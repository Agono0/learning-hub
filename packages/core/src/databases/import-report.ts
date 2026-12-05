export type ImportReason =
  | 'bad_date'
  | 'bad_number'
  | 'bad_checkbox'
  | 'unknown_option_policy'
  | 'too_long'
  | 'invalid_value'
  | 'column_count'
export interface DatabaseImportIssue {
  row: number
  column: number
  raw: string
  propertyId: string
  reason: ImportReason
}
/** Protect text cells from spreadsheet formula execution, including after leading whitespace. */
export function spreadsheetText(value: string): string {
  return /^[\s]*[=+\-@]/.test(value) ? `'${value}` : value
}
export function csvField(value: string, protect = true): string {
  const safe = protect ? spreadsheetText(value) : value
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}
export function importReportCsv(
  header: string[],
  rows: { row: number; cells: string[] }[],
  issues: DatabaseImportIssue[],
): string {
  const lines = [[...header, '_source_row', '_errors'].map((s) => csvField(s)).join(',')]
  for (const row of rows)
    lines.push(
      [
        ...row.cells,
        String(row.row),
        issues
          .filter((i) => i.row === row.row)
          .map((i) => `${i.column}:${i.reason}`)
          .join('; '),
      ]
        .map((s) => csvField(s))
        .join(','),
    )
  return '\uFEFF' + lines.join('\r\n') + '\r\n'
}
