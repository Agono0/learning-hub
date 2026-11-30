/**
 * Response CSV export (FRS-007, spec 14.3).
 *
 * One file per form: a header row per field in field order plus submitted
 * time and status (rule 1), UTF-8 with a byte order mark so spreadsheets
 * open Arabic text correctly (rule 2), RFC 4180 quoting tested with a
 * comma, a quote and a newline (rule 4), and a stated multi-select
 * separator documented in the header comment (rule 3).
 */

/** The multi-select separator (rule 3): stated here and in the header
 * comment, never guessed by the reader. */
export const MULTI_VALUE_SEPARATOR = ' | '

/** UTF-8 BOM (rule 2). */
export const CSV_BOM = '﻿'

export interface ExportField {
  id: string
  label: string
}

export interface ExportRow {
  values: Record<string, unknown>
  createdAt: string
  status: string
  /** Included when the owner asks for it (rule 7). */
  formVersionId?: string | null
}

/** RFC 4180 quoting (rule 4): a comma, a quote or a newline forces quoting,
 * and a quote doubles. */
function csvCell(value: unknown): string {
  if (value === null || value === undefined) return ''
  const text = Array.isArray(value) ? value.map(String).join(MULTI_VALUE_SEPARATOR) : String(value)
  if (/[",\r\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`
  return text
}

/**
 * Build the CSV. `filterNote` names the active filter (rule 5: the export
 * honors the current filter and the filename says so — the filename is the
 * caller's job, the note goes in the header comment row).
 */
export function responsesToCsv(
  fields: ExportField[],
  rows: ExportRow[],
  opts: { filterNote?: string; includeVersion?: boolean } = {},
): string {
  const lines: string[] = []
  // The header comment documents the separator (rule 3) and the filter.
  lines.push(
    `# multi-value separator: "${MULTI_VALUE_SEPARATOR}"${opts.filterNote ? `; filter: ${opts.filterNote}` : ''}`,
  )
  const header = [...fields.map((f) => f.label), 'submitted_at', 'status']
  if (opts.includeVersion) header.push('form_version')
  lines.push(header.map(csvCell).join(','))
  for (const row of rows) {
    const cells = fields.map((f) => csvCell(row.values[f.id]))
    cells.push(csvCell(row.createdAt), csvCell(row.status))
    if (opts.includeVersion) cells.push(csvCell(row.formVersionId ?? ''))
    lines.push(cells.join(','))
  }
  return CSV_BOM + lines.join('\r\n') + '\r\n'
}
