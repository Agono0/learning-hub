/**
 * Reading our own notes CSV back in: the other half of `notesToCsv`.
 *
 * `notesToCsv` writes eight fixed columns and then one `property:` column per
 * page property. The generic CSV path knows nothing about that shape, so a
 * learner who exported their notes and imported the same file back got a
 * different set of notes: `status`, `supertag`, `folder` and both timestamps
 * landed as page properties while the note itself took the default status, and
 * every property arrived under its `property:` column name (so the next export
 * carried `property:property:course`). The round-trip test in
 * `apps/web/tests/notes-transfer-api.test.ts` pins the fixed behaviour.
 *
 * This module recognises that exact header - the eight fixed columns, in the
 * order `notesToCsv` writes them - and reads each row back into the fields a
 * note really has. It is deliberately strict about the header: a spreadsheet
 * that merely happens to have `title` and `content` columns is somebody else's
 * table, and keeps going through the generic mapping where the user sees and
 * confirms every column.
 */
import { NOTES_CSV_COLUMNS, PROPERTY_COLUMN_PREFIX } from '../export/csv'
import {
  NOTE_STATUSES,
  SUPERTAG_TEMPLATES,
  isIsoTimestamp,
  isNoteStatus,
  isSupertagKey,
  type SupertagKey,
} from '../notes'
import type { PARStatus } from '../types'
import { issue, type ImportIssue } from './types'

/** One row of our own notes CSV, read back into note-shaped values. */
export interface NotesCsvRecord {
  /** 1-based source row (the header is row 1), for the dry-run report. */
  sourceRow: number
  /** The `id` cell as written; the repeat-import identity for this row. */
  sourceId: string
  title: string
  content: string
  /** Folder path the note was exported from, "" at the root. */
  folderPath: string
  status?: PARStatus
  supertag?: SupertagKey
  createdAt?: string
  updatedAt?: string
  /** Page properties, with the `property:` column prefix stripped. */
  properties: Record<string, string>
}

export interface NotesCsvReadResult {
  records: NotesCsvRecord[]
  issues: ImportIssue[]
}

const FIXED_COLUMNS: readonly string[] = NOTES_CSV_COLUMNS

/**
 * True when this header is a notes CSV this app wrote.
 *
 * Every fixed column has to be there, in order, before the properties start.
 * A looser test ("has a title and a content column") would take over a user's
 * unrelated spreadsheet and silently rename its columns.
 */
export function looksLikeNotesCsv(header: readonly string[]): boolean {
  if (header.length < FIXED_COLUMNS.length) return false
  return FIXED_COLUMNS.every(
    (name, index) => (header[index] ?? '').trim().toLowerCase() === name,
  )
}

/** First index of each header name, lower-cased; a duplicate keeps the first. */
function indexByHeader(header: readonly string[]): Map<string, number> {
  const index = new Map<string, number>()
  header.forEach((name, position) => {
    const key = name.trim().toLowerCase()
    if (!index.has(key)) index.set(key, position)
  })
  return index
}

function readTimestamp(
  value: string,
  column: string,
  sourceRow: number,
  issues: ImportIssue[],
): string | undefined {
  const text = value.trim()
  if (text === '') return undefined
  if (isIsoTimestamp(text)) return text
  issues.push(
    issue(
      'warning',
      'notes-csv-date',
      `row ${sourceRow}, column "${column}"`,
      `"${text.slice(0, 40)}" is not an ISO timestamp; the import time is used instead`,
    ),
  )
  return undefined
}

/**
 * Read a notes CSV (already parsed by `parseCsv`) into records.
 *
 * Cells are taken as written: a note body keeps its leading spaces, blank lines
 * and trailing newline, because that is the text the learner typed. A property
 * whose cell is empty is not created, so re-importing does not fill a note with
 * empty properties it never had.
 */
export function readNotesCsv(
  header: readonly string[],
  rows: readonly (readonly string[])[],
  rowNumbers: readonly number[] = rows.map((_, index) => index + 2),
): NotesCsvReadResult {
  const issues: ImportIssue[] = []
  const at = indexByHeader(header)
  const cell = (row: readonly string[], column: string): string => {
    const index = at.get(column)
    return index === undefined ? '' : (row[index] ?? '')
  }
  const records: NotesCsvRecord[] = []

  for (let r = 0; r < rows.length; r += 1) {
    const row = rows[r] ?? []
    const sourceRow = rowNumbers[r] ?? r + 2
    const titleCell = cell(row, 'title').trim()
    const content = cell(row, 'content')
    if (titleCell === '' && content.trim() === '') {
      issues.push(
        issue(
          'warning',
          'notes-csv-empty-row',
          `row ${sourceRow}`,
          'the row has neither a title nor a body; it was skipped',
        ),
      )
      continue
    }

    const statusCell = cell(row, 'status').trim()
    let status: PARStatus | undefined
    if (statusCell !== '') {
      if (isNoteStatus(statusCell)) status = statusCell
      else {
        issues.push(
          issue(
            'warning',
            'notes-csv-status',
            `row ${sourceRow}, column "status"`,
            `"${statusCell.slice(0, 40)}" is not a note status (${NOTE_STATUSES.join(', ')}); the note takes the default status`,
          ),
        )
      }
    }

    const supertagCell = cell(row, 'supertag').trim()
    let supertag: SupertagKey | undefined
    if (supertagCell !== '') {
      if (isSupertagKey(supertagCell)) supertag = supertagCell
      else {
        issues.push(
          issue(
            'warning',
            'notes-csv-supertag',
            `row ${sourceRow}, column "supertag"`,
            `"${supertagCell.slice(0, 40)}" is not a supertag (${Object.keys(SUPERTAG_TEMPLATES).join(', ')}); the note is imported untyped`,
          ),
        )
      }
    }

    const properties: Record<string, string> = {}
    for (let index = FIXED_COLUMNS.length; index < header.length; index += 1) {
      const name = (header[index] ?? '').trim()
      if (name === '') continue
      const key = name.toLowerCase().startsWith(PROPERTY_COLUMN_PREFIX)
        ? name.slice(PROPERTY_COLUMN_PREFIX.length)
        : name
      const value = row[index] ?? ''
      if (key === '' || value === '') continue
      properties[key] = value
    }

    records.push({
      sourceRow,
      sourceId: cell(row, 'id').trim(),
      title: titleCell === '' ? `Row ${sourceRow}` : titleCell,
      content,
      folderPath: cell(row, 'folder')
        .trim()
        .replace(/\\/g, '/')
        .replace(/^\/+|\/+$/g, ''),
      status,
      supertag,
      createdAt: readTimestamp(cell(row, 'created_at'), 'created_at', sourceRow, issues),
      updatedAt: readTimestamp(cell(row, 'updated_at'), 'updated_at', sourceRow, issues),
      properties,
    })
  }

  return { records, issues }
}
