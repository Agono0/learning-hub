/**
 * Pure helpers for the import, undo, export and paste panels (DBS-305,
 * DBS-314, DBS-177): turning pasted cells into an import input, matching
 * columns to properties, and the one-line history labels. No React, no fetch.
 */
import type { DatabaseState } from '@learning-hub/core/databases/types'
import {
  parseDatabaseDelimited,
  type DatabaseImportInput,
} from '@learning-hub/core/databases/csv-import'
import { analyzePaste, PASTE_ROW_LIMIT } from '@learning-hub/core/databases/index'

/** Property per header by exact name (case and Unicode form insensitive); no guess on ties. */
export function autoMapping(database: DatabaseState, header: string[]): (string | null)[] {
  return header.map((h) => {
    const matches = database.properties.filter(
      (p) =>
        p.deletedAt === null &&
        !['created_time', 'edited_time', 'formula'].includes(p.type) &&
        p.name.normalize('NFC').toLowerCase() === h.trim().normalize('NFC').toLowerCase(),
    )
    return matches.length === 1 ? matches[0].id : null
  })
}

export type PasteOutcome =
  | { kind: 'input'; input: DatabaseImportInput }
  | { kind: 'large'; rows: number; csv: string }
  | { kind: 'not-table' }

/**
 * Pasted spreadsheet cells become the same import input a TSV file would, so
 * mapping, preview, duplicates and undo all behave the same. Over the row
 * limit the caller offers a CSV file instead. `header` names the first row's
 * cells; the importer reads the first row as the header.
 */
export function pasteToImport(database: DatabaseState, text: string): PasteOutcome {
  const a = analyzePaste(text)
  if (!a.isTable) return { kind: 'not-table' }
  if (a.tooLarge) return { kind: 'large', rows: a.rows, csv: a.csv }
  return {
    kind: 'input',
    input: {
      source: text,
      header: true,
      delimiter: '\t',
      mapping: autoMapping(
        database,
        parseDatabaseDelimited(text, { delimiter: '\t', header: true }).header,
      ),
      locale: { decimal: '.', dateOrder: 'iso' },
      onDuplicate: 'skip',
      createOptions: false,
    },
  }
}
export { PASTE_ROW_LIMIT }

/** Short date and time in the user's locale, Latin digits so history lines align. */
export function whenLabel(ms: number, locale: string): string {
  return new Intl.DateTimeFormat(locale.startsWith('ar') ? 'ar-u-nu-latn' : locale || 'en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(ms))
}

const FORMAT_LABELS = { csv: 'CSV', markdown: 'Markdown', json: 'JSON' } as const
export const exportFormatLabel = (f: 'csv' | 'markdown' | 'json') => FORMAT_LABELS[f]
const SOURCE_LABELS = { csv: 'CSV', json: 'JSON', trello: 'Trello', markdown: 'Markdown' } as const
export const importSourceLabel = (s: 'csv' | 'json' | 'trello' | 'markdown') => SOURCE_LABELS[s]
