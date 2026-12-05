/**
 * CSV import: a strict RFC 4180 reader, column-type inference and row mapping.
 *
 * A spreadsheet export is the most common "bring my data in" file, and it is
 * also the most ambiguous: a header row is required (IPT-002 rule 4), a cell
 * that cannot be read as the type the user chose is reported and its row is
 * skipped rather than silently coerced (rule 5), and a quoted cell may legally
 * contain commas, quotes and line breaks, so a naive `split(',')` would corrupt
 * every note body with a paragraph in it.
 */
import { issue, type ImportIssue } from './types'

export interface CsvParseResult {
  /** Column names from the first record, trimmed and de-duplicated. */
  header: string[]
  /** Data records, each the same length as the header. */
  rows: string[][]
  /** 1-based source row number for each entry of `rows` (header is row 1). */
  rowNumbers: number[]
  issues: ImportIssue[]
}

export interface CsvParseOptions {
  /** Hard cap so a wrong file cannot hang the UI. Defaults to 50 000 rows. */
  maxRows?: number
}

/**
 * Parse CSV text. Handles the BOM, CRLF and LF line endings, quoted fields
 * with doubled quotes, and quoted fields that span lines.
 *
 * Malformed input is not "repaired": an unterminated quote at end of file is
 * reported, and the partial record is kept so the user can see where it broke.
 */
export function parseCsv(text: string, opts: CsvParseOptions = {}): CsvParseResult {
  const maxRows = opts.maxRows ?? 50_000
  const issues: ImportIssue[] = []
  const source = text.replace(/^\uFEFF/, '')
  const records: string[][] = []
  let field = ''
  let record: string[] = []
  let inQuotes = false
  let line = 1
  let recordStartLine = 1
  let i = 0

  const pushField = () => {
    record.push(field)
    field = ''
  }
  const pushRecord = () => {
    pushField()
    records.push(record)
    record = []
    recordStartLine = line + 1
  }

  while (i < source.length) {
    const ch = source[i] as string
    if (inQuotes) {
      if (ch === '"') {
        if (source[i + 1] === '"') {
          field += '"'
          i += 2
          continue
        }
        inQuotes = false
        i += 1
        continue
      }
      if (ch === '\n') line += 1
      field += ch
      i += 1
      continue
    }
    if (ch === '"') {
      if (field !== '') {
        // A quote inside an unquoted field is data, not a delimiter; keep it
        // and note it once so the user knows the file is sloppy.
        issues.push(
          issue(
            'info',
            'csv-quote',
            `row ${recordStartLine}`,
            'a quote appeared mid-field; kept as text',
          ),
        )
      }
      inQuotes = true
      i += 1
      continue
    }
    if (ch === ',') {
      pushField()
      i += 1
      continue
    }
    if (ch === '\r') {
      // CRLF: consume both; a lone CR is also a record separator.
      if (source[i + 1] === '\n') i += 1
      line += 1
      pushRecord()
      i += 1
      continue
    }
    if (ch === '\n') {
      line += 1
      pushRecord()
      i += 1
      continue
    }
    field += ch
    i += 1
  }
  if (inQuotes) {
    issues.push(
      issue(
        'warning',
        'csv-unterminated',
        `row ${recordStartLine}`,
        'a quoted cell is never closed; the file ends inside it',
      ),
    )
  }
  if (field !== '' || record.length > 0) pushRecord()

  // Drop a trailing empty record produced by a final newline.
  while (records.length > 0) {
    const last = records[records.length - 1] ?? []
    if (last.length === 1 && (last[0] ?? '').trim() === '') records.pop()
    else break
  }

  if (records.length === 0) {
    return {
      header: [],
      rows: [],
      rowNumbers: [],
      issues: [...issues, issue('error', 'csv-empty', '', 'the file has no records')],
    }
  }

  const rawHeader = records[0] ?? []
  const seen = new Map<string, number>()
  const header = rawHeader.map((raw, index) => {
    const trimmed = raw.trim().replace(/^"(.*)"$/, '$1')
    const base = trimmed === '' ? `column_${index + 1}` : trimmed
    const count = (seen.get(base.toLowerCase()) ?? 0) + 1
    seen.set(base.toLowerCase(), count)
    return count === 1 ? base : `${base} (${count})`
  })

  const rows: string[][] = []
  const rowNumbers: number[] = []
  for (let r = 1; r < records.length; r += 1) {
    if (rows.length >= maxRows) {
      issues.push(
        issue(
          'error',
          'csv-too-many-rows',
          `row ${r + 1}`,
          `the file has more than ${maxRows} rows; the rest was not read`,
        ),
      )
      break
    }
    const raw = records[r] ?? []
    // Pad short records and report long ones: a row must line up with the header.
    const padded = [...raw]
    if (padded.length < header.length) {
      issues.push(
        issue(
          'warning',
          'csv-short-row',
          `row ${r + 1}`,
          `row has ${padded.length} cells, header has ${header.length}; missing cells are empty`,
        ),
      )
      while (padded.length < header.length) padded.push('')
    } else if (padded.length > header.length) {
      issues.push(
        issue(
          'warning',
          'csv-long-row',
          `row ${r + 1}`,
          `row has ${padded.length} cells, header has ${header.length}; extra cells were dropped`,
        ),
      )
      padded.length = header.length
    }
    rows.push(padded)
    rowNumbers.push(r + 1)
  }

  return { header, rows, rowNumbers, issues }
}

/** Types a column can be imported as. Kept small: every type needs a test. */
export type ImportColumnType = 'text' | 'number' | 'boolean' | 'date'

export interface CsvColumnMapping {
  /** Source column name (as parsed from the header). */
  column: string
  /** Target page property name, or "title" for the note title. */
  target: string
  type: ImportColumnType
}

export interface CsvMapping {
  columns: CsvColumnMapping[]
  /** Keep columns the mapping does not name as text properties. */
  keepUnknown: boolean
}

/** ISO date or a plain `YYYY-MM-DD` / `YYYY/MM/DD`; time optional. */
const DATE_RE = /^\d{4}[-/]\d{1,2}[-/]\d{1,2}([ T]\d{1,2}:\d{2}(:\d{2})?)?$/
const NUMBER_RE = /^-?\d+(\.\d+)?$/
const BOOLEAN_VALUES = new Set(['true', 'false', 'yes', 'no', '1', '0'])

/** Does this cell read as the chosen type? Returns the reason when it does not. */
export function checkCellValue(
  type: ImportColumnType,
  value: string,
): { ok: boolean; reason?: string } {
  const text = value.trim()
  if (text === '') return { ok: true }
  switch (type) {
    case 'number':
      return NUMBER_RE.test(text) ? { ok: true } : { ok: false, reason: 'not a number' }
    case 'boolean':
      return BOOLEAN_VALUES.has(text.toLowerCase())
        ? { ok: true }
        : { ok: false, reason: 'not a boolean (true/false/yes/no/1/0)' }
    case 'date':
      return DATE_RE.test(text) ? { ok: true } : { ok: false, reason: 'not a date (YYYY-MM-DD)' }
    default:
      return { ok: true }
  }
}

/**
 * Infer a mapping from the header and the first few data rows.
 *
 * A type is only inferred when EVERY non-empty sample matches it, so one
 * "n/a" in a numeric column keeps the column as text instead of dropping the
 * rows later (IPT-003 rule 4: a disagreement is flagged, not applied silently).
 */
export function inferCsvMapping(
  header: readonly string[],
  sampleRows: readonly (readonly string[])[],
  opts: { titleColumn?: string } = {},
): CsvMapping {
  const sampleCount = Math.min(sampleRows.length, 20)
  const columns: CsvColumnMapping[] = header.map((column, index) => {
    const values = sampleRows
      .slice(0, sampleCount)
      .map((row) => (row[index] ?? '').trim())
      .filter((value) => value !== '')
    let type: ImportColumnType = 'text'
    if (values.length > 0) {
      if (values.every((value) => checkCellValue('number', value).ok)) type = 'number'
      else if (values.every((value) => checkCellValue('boolean', value).ok)) type = 'boolean'
      else if (values.every((value) => checkCellValue('date', value).ok)) type = 'date'
    }
    const lower = column.toLowerCase()
    const isTitle =
      (opts.titleColumn && column === opts.titleColumn) ||
      lower === 'title' ||
      lower === 'name' ||
      lower === 'page'
    return { column, target: isTitle ? 'title' : column, type: isTitle ? 'text' : type }
  })
  return { columns, keepUnknown: true }
}

export interface CsvRecord {
  /** 1-based source row, for the report. */
  sourceRow: number
  title: string
  /** Target property -> cell text. */
  values: Record<string, string>
}

export interface ApplyCsvResult {
  records: CsvRecord[]
  issues: ImportIssue[]
}

/**
 * Apply a mapping to parsed rows.
 *
 * A row whose cell does not read as the mapped type is SKIPPED with a report
 * line naming the row, the column and the value (IPT-002 rule 5). It is never
 * coerced ("three" is not 0) and never silently imported as text, because that
 * would make the database disagree with the spreadsheet.
 */
export function applyCsvMapping(
  mapping: CsvMapping,
  header: readonly string[],
  rows: readonly (readonly string[])[],
  rowNumbers: readonly number[] = rows.map((_, i) => i + 2),
): ApplyCsvResult {
  const issues: ImportIssue[] = []
  const indexOf = new Map(header.map((name, index) => [name, index]))
  const mapped = mapping.columns.filter((column) => indexOf.has(column.column))
  const unmapped = header.filter((name) => !mapped.some((column) => column.column === name))

  for (const column of mapping.columns) {
    if (!indexOf.has(column.column)) {
      issues.push(
        issue(
          'warning',
          'csv-missing-column',
          column.column,
          `the mapping names a column that is not in this file`,
        ),
      )
    }
  }
  if (mapping.keepUnknown && unmapped.length > 0) {
    issues.push(
      issue(
        'info',
        'csv-unmapped',
        '',
        `kept ${unmapped.length} unmapped column(s) as text: ${unmapped.join(', ')}`,
      ),
    )
  }

  const records: CsvRecord[] = []
  for (let r = 0; r < rows.length; r += 1) {
    const row = rows[r] ?? []
    const sourceRow = rowNumbers[r] ?? r + 2
    const values: Record<string, string> = {}
    let failed = false
    for (const column of mapped) {
      const index = indexOf.get(column.column)
      const cell = index === undefined ? '' : (row[index] ?? '')
      const check = checkCellValue(column.type, cell)
      if (!check.ok) {
        issues.push(
          issue(
            'warning',
            'cell-type',
            `row ${sourceRow}, column "${column.column}"`,
            `value "${cell.slice(0, 60)}" is ${check.reason}; the row was skipped`,
          ),
        )
        failed = true
        break
      }
      values[column.target] = cell.trim()
    }
    if (failed) continue
    if (mapping.keepUnknown) {
      for (const name of unmapped) {
        const index = indexOf.get(name)
        if (index === undefined) continue
        values[name] = (row[index] ?? '').trim()
      }
    }
    const title =
      (values['title'] ?? '').trim() ||
      (mapped.length > 0 ? (row[indexOf.get(mapped[0]!.column) ?? 0] ?? '').trim() : '') ||
      `Row ${sourceRow}`
    if (values['title'] !== undefined) delete values['title']
    records.push({ sourceRow, title, values })
  }
  return { records, issues }
}
