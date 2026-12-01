/**
 * DBS-330 grid cell copy: cells out of the grid as tab separated text, the
 * format a spreadsheet pastes back. Values keep their stored meaning, never a
 * formatted label: dates stay ISO, numbers stay plain, options copy their
 * labels (the same per-type rules as the CSV export, DBS-176 family). Nothing
 * here reads or writes storage.
 */
import { exportCell } from './csv-export'
import type { DatabaseProperty, DatabaseRow } from './types'

/** A field is quoted only when it would otherwise break a row or a column. */
export function tsvField(value: string): string {
  return /["\t\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value
}

export interface GridCopyInput {
  /** Rows in the order they are shown. */
  rows: readonly DatabaseRow[]
  /** Visible properties, in view order. */
  properties: readonly DatabaseProperty[]
  /** Put the property names on the first line. */
  header?: boolean
  locale?: string
}

/**
 * The selected cells as TSV. One line per row, one column per property, in the
 * order given, so the copy follows the view rather than the table definition.
 */
export function gridCopyTsv({
  rows,
  properties,
  header = false,
  locale = 'en',
}: GridCopyInput): string {
  const lines: string[] = []
  if (header) lines.push(properties.map((p) => tsvField(p.name)).join('\t'))
  for (const row of rows)
    lines.push(properties.map((p) => tsvField(exportCell(row, p, locale))).join('\t'))
  return lines.join('\n')
}
