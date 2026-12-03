/**
 * Exporting the cohort gradebook (spec 20.04 LMS-054).
 *
 * A teacher exports the gradebook as a CSV that opens in a spreadsheet with no
 * conversion step: UTF-8 with a byte order mark, so Arabic names open
 * correctly. Columns are the learner handle, then the display name when the
 * teacher asked for names, then one column per graded item in course order,
 * then the computed total and the course's band if it has one. A missing grade
 * is an empty cell and never a zero, so an average cannot be inflated by
 * absence. The file name carries the cohort and the date, and the file says it
 * is a snapshot because a later grade change does not update it. A one-row
 * export exists for a single learner.
 *
 * Pure: the caller writes the returned text.
 */

export const BOM = '\uFEFF'

export interface ExportColumn {
  itemId: string
  label: string
}

export interface ExportRow {
  handle: string
  displayName: string
  /** Marks by item id; a missing entry is an absent grade, not a zero. */
  marks: Record<string, number | null>
  total: number
  band?: string
}

/** A cell that starts with a formula character is prefixed, so a name is never a formula. */
function cell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

function numberCell(value: number | null | undefined): string {
  return value === null || value === undefined ? '' : String(value)
}

export interface ExportInput {
  cohortName: string
  exportedAt: Date
  columns: readonly ExportColumn[]
  rows: readonly ExportRow[]
  /** Off by default; a handle-only file is safer to share. */
  includeNames: boolean
  hasBand: boolean
}

/** The header row, in the order the teacher will read it. */
export function header(input: {
  columns: readonly ExportColumn[]
  includeNames: boolean
  hasBand: boolean
}): string[] {
  const head = ['handle']
  if (input.includeNames) head.push('name')
  head.push(...input.columns.map((c) => c.label), 'total')
  if (input.hasBand) head.push('band')
  return head
}

export function gradebookCsv(input: ExportInput): string {
  const lines = [header(input).map(cell).join(',')]
  for (const row of input.rows) {
    const line = [cell(row.handle)]
    if (input.includeNames) line.push(cell(row.displayName))
    for (const column of input.columns) line.push(numberCell(row.marks[column.itemId]))
    line.push(numberCell(row.total))
    if (input.hasBand) line.push(cell(row.band ?? ''))
    lines.push(line.join(','))
  }
  return BOM + lines.join('\r\n') + '\r\n'
}

/** The cohort name and the export date, with nothing personal beyond the cohort. */
export function fileName(cohortName: string, exportedAt: Date): string {
  const date = exportedAt.toISOString().slice(0, 10)
  const slug = cohortName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
    .replace(/^-|-$/g, '')
  return `${slug || 'cohort'}-grades-${date}.csv`
}

/** The line the teacher sees, so nobody treats the file as live. */
export const SNAPSHOT_NOTE =
  'This file is a snapshot taken when it was exported. Later grade changes are not included.'

/** A one-row file for a parent meeting. */
export function singleLearnerCsv(input: Omit<ExportInput, 'rows'> & { row: ExportRow }): string {
  return gradebookCsv({ ...input, rows: [input.row] })
}
