/**
 * Gradebook export for a teacher (spec LMS-097). Pure rules: no I/O, no clock.
 * The columns are fixed and listed before the export, the file carries no submission text, no files
 * and no notes, an ungraded row has an empty total rather than a zero, and a value that starts with
 * a formula character is prefixed so a spreadsheet never runs it.
 */

export const EXPORT_COLUMNS = [
  'learner',
  'assignment',
  'submitted_at',
  'late',
  'total',
  'maximum',
  'release_state',
] as const

export type ExportColumn = (typeof EXPORT_COLUMNS)[number]

export const EXPORT_ROW_CAP = 50_000

const FORMULA_START = ['=', '+', '-', '@', '\t', '\r']

/** A value that a spreadsheet would run is prefixed, so the file is data and not instructions. */
export function escapeFormula(value: string): string {
  return value.length > 0 && FORMULA_START.includes(value[0]!) ? `'${value}` : value
}

function cell(value: string): string {
  const escaped = escapeFormula(value)
  return /[",\n]/.test(escaped) ? `"${escaped.replace(/"/g, '""')}"` : escaped
}

export interface ExportRow {
  learner: string
  assignment: string
  submittedAt: number | null
  zone: string
  late: boolean
  /** Null means ungraded, and it is written as an empty cell, never a zero. */
  total: number | null
  maximum: number
  releaseState: 'released' | 'not_released'
}

export type ExportError = { code: 'too_many_rows'; cap: number }

export function csvHeader(): string {
  return EXPORT_COLUMNS.join(',')
}

function timeCell(row: ExportRow): string {
  if (row.submittedAt === null) return ''
  const formatted = new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: row.zone,
  }).format(new Date(row.submittedAt))
  const offset =
    new Intl.DateTimeFormat('en-GB', { timeZoneName: 'shortOffset', timeZone: row.zone })
      .formatToParts(new Date(row.submittedAt))
      .find((part) => part.type === 'timeZoneName')?.value ?? ''
  return `${formatted} ${offset}`.trim()
}

/** The whole file, or a refusal that names the cap when the course is too large. */
export function csvFor(
  rows: ExportRow[],
): { ok: true; csv: string } | { ok: false; error: ExportError } {
  if (rows.length > EXPORT_ROW_CAP)
    return { ok: false, error: { code: 'too_many_rows', cap: EXPORT_ROW_CAP } }
  const lines = [csvHeader()]
  for (const row of rows) {
    lines.push(
      [
        cell(row.learner),
        cell(row.assignment),
        cell(timeCell(row)),
        cell(row.late ? 'late' : 'on time'),
        row.total === null ? '' : String(row.total),
        String(row.maximum),
        row.releaseState === 'released' ? 'released' : 'not released',
      ].join(','),
    )
  }
  return { ok: true, csv: `${lines.join('\n')}\n` }
}
