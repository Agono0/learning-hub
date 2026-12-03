/**
 * CSV export: RFC 4180 text that a spreadsheet opens correctly in Arabic.
 *
 * Two details decide whether this works in the real world:
 * 1. A UTF-8 byte-order mark at the start. Excel on Windows reads a BOM-less
 *    UTF-8 file as the local code page, which turns Arabic titles into
 *    mojibake. XAR-002 rule 5 asks for the BOM and for the README to say so.
 * 2. RFC 4180 quoting for any cell holding a quote, a comma, a carriage return
 *    or a newline (rule 6). A note body with paragraphs must stay in ONE cell,
 *    which means embedded quotes are doubled, never escaped with a backslash.
 *
 * The reader lives in `../import/csv.ts`; the two are tested together so a
 * file this module writes is a file that module can read back.
 */
import { notePropertiesForExport, type ExportableNote } from './markdown'

/** Quote one cell per RFC 4180. `null`/`undefined` become an empty cell. */
export function csvQuoteCell(value: unknown): string {
  if (value === null || value === undefined) return ''
  const text = typeof value === 'string' ? value : String(value)
  // Quote when the value could otherwise change the row/column structure, or
  // when it has leading/trailing whitespace a spreadsheet would trim.
  if (/[",\r\n]/.test(text) || /^\s|\s$/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

/** Build a CSV document: header row, then rows, CRLF line endings per RFC 4180. */
export function toCsv(header: readonly string[], rows: readonly (readonly unknown[])[]): string {
  const lines = [header.map(csvQuoteCell).join(',')]
  for (const row of rows) lines.push(row.map(csvQuoteCell).join(','))
  return `${lines.join('\r\n')}\r\n`
}

/**
 * Prefix the UTF-8 byte-order mark. Applied once, at the point the file is
 * produced, so no caller can forget it or double it.
 */
export function withBom(csv: string): string {
  return csv.startsWith('\uFEFF') ? csv : `\uFEFF${csv}`
}

/** Fixed columns every notes CSV starts with, in this order. */
export const NOTES_CSV_COLUMNS = [
  'id',
  'title',
  'folder',
  'status',
  'supertag',
  'created_at',
  'updated_at',
  'content',
] as const

/**
 * Property columns are prefixed so a user property named "id" or "title"
 * cannot collide with a fixed column. The prefix is part of the format: the
 * notes reader (`../import/notes-csv.ts`) strips it back off when the file
 * comes home, so a round trip keeps the property's own name.
 */
export const PROPERTY_COLUMN_PREFIX = 'property:'

/**
 * Serialize notes as one CSV table.
 *
 * Why a notes table at all when the spec says "CSV per database": databases
 * (bundle 3) do not exist yet, and notes are the only user collection with
 * typed properties today. This is the portable tabular form of the notes the
 * user actually has; the per-database CSV export lands with bundle 3 and reuses
 * {@link toCsv} unchanged.
 */
export function notesToCsv(notes: readonly ExportableNote[]): string {
  const propertyKeys = new Set<string>()
  const propertiesByNote = notes.map((note) => notePropertiesForExport(note))
  for (const properties of propertiesByNote) {
    for (const key of Object.keys(properties)) propertyKeys.add(key)
  }
  const propertyColumns = [...propertyKeys].sort()
  const header = [
    ...NOTES_CSV_COLUMNS,
    ...propertyColumns.map((k) => `${PROPERTY_COLUMN_PREFIX}${k}`),
  ]
  const rows = notes.map((note, index) => [
    note.id,
    note.title,
    note.fields?.source_folder ?? '',
    note.status ?? '',
    note.supertag ?? '',
    note.createdAt ?? '',
    note.updatedAt ?? '',
    note.content,
    ...propertyColumns.map((key) => propertiesByNote[index]?.[key] ?? ''),
  ])
  return withBom(toCsv(header, rows))
}
