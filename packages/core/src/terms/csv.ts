/** TXM-007: terms import and export as CSV, and a round trip keeps every field. */
import { makeTerm, type Term } from './types'

export const TERM_CSV_HEADER = ['term', 'definition', 'tags', 'course', 'document'] as const

function quote(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

export function termsToCsv(terms: Term[]): string {
  const lines = [TERM_CSV_HEADER.join(',')]
  for (const t of terms) {
    lines.push(
      [t.term, t.definition, t.tags.join(' '), t.courseId ?? '', t.documentId ?? '']
        .map(quote)
        .join(','),
    )
  }
  return `${lines.join('\n')}\n`
}

/** Splits one CSV record, honouring quotes and doubled quotes inside them. */
function splitRecord(line: string): string[] {
  const cells: string[] = []
  let cell = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]!
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cell += '"'
        i += 1
      } else if (ch === '"') inQuotes = false
      else cell += ch
      continue
    }
    if (ch === '"') inQuotes = true
    else if (ch === ',') {
      cells.push(cell)
      cell = ''
    } else cell += ch
  }
  cells.push(cell)
  return cells
}

export interface CsvImportResult {
  terms: Term[]
  errors: { row: number; reason: string }[]
}

/**
 * Rule 2, encoding: a byte order mark is stripped and a first line that names
 * the columns is skipped, so a file saved by a spreadsheet imports.
 * Rule 3: a row with no term is an error with its row number, not a silent skip.
 */
export function csvToTerms(
  csv: string,
  now: string,
  defaults: { courseId?: string | null; documentId?: string | null } = {},
): CsvImportResult {
  const text = csv.replace(/^\uFEFF/, '')
  const rows = text.split(/\r?\n/).filter((line) => line.trim() !== '')
  const terms: Term[] = []
  const errors: { row: number; reason: string }[] = []
  let start = 0
  if (rows.length > 0) {
    const head = splitRecord(rows[0]!).map((c) => c.trim().toLowerCase())
    if (head[0] === 'term') start = 1
  }
  for (let i = start; i < rows.length; i += 1) {
    const cells = splitRecord(rows[i]!)
    const term = (cells[0] ?? '').trim()
    if (!term) {
      errors.push({ row: i + 1, reason: 'missing term' })
      continue
    }
    terms.push(
      makeTerm(
        {
          term,
          definition: cells[1] ?? '',
          tags: (cells[2] ?? '').split(/[\s,]+/).filter(Boolean),
          courseId: (cells[3] ?? '').trim() || (defaults.courseId ?? null),
          documentId: (cells[4] ?? '').trim() || (defaults.documentId ?? null),
        },
        now,
      ),
    )
  }
  return { terms, errors }
}
