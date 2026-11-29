import type { AnnotationRecord } from './types'

export type AnnotationExportFormat = 'markdown' | 'csv' | 'citations'

/**
 * The fixed CSV header (ANN-009 rule 2). `author`, `page` and `color` stay in the file so the
 * shape never changes, but highlights do not store them yet, so those cells are empty. That
 * is a known gap, not a bug: adding the fields needs a migration and belongs to a later slice.
 */
export const ANNOTATION_CSV_COLUMNS = [
  'document',
  'author',
  'page',
  'quote',
  'note',
  'color',
  'created',
] as const

/** UTF-8 byte order mark so spreadsheet apps open Arabic text correctly. */
export const CSV_BOM = '\uFEFF'

function csvCell(value: string): string {
  // Neutralize spreadsheet formulas (a quote can start with = + - @) and quote the cell.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(safe) || safe !== value ? `"${safe.replace(/"/g, '""')}"` : safe
}

export function annotationsToCsv(rows: AnnotationRecord[]): string {
  const lines = [ANNOTATION_CSV_COLUMNS.join(',')]
  for (const a of rows) {
    lines.push(
      [a.sourceTitle, '', '', a.text, a.note ?? '', '', a.createdAt.slice(0, 10)]
        .map(csvCell)
        .join(','),
    )
  }
  return CSV_BOM + lines.join('\r\n') + '\r\n'
}

/**
 * Citation line (rule 3). Sources store a title, an optional URL and the day they were added.
 * They do not store author, publication year or page, so every line says what is missing
 * instead of guessing; the added year is shown as "added", never as a publication year.
 */
export function citationLine(
  a: Pick<AnnotationRecord, 'sourceTitle' | 'sourceUrl' | 'sourceAddedAt'>,
): string {
  const parts = [a.sourceTitle.trim() || 'Untitled source']
  if (a.sourceUrl) parts.push(`<${a.sourceUrl}>`)
  parts.push(`added ${a.sourceAddedAt.slice(0, 10)}`)
  return `${parts.join(', ')} (metadata incomplete: author, year, page)`
}

/** Groups by source in the order sources first appear, keeping each source's own order. */
function groupBySource(rows: AnnotationRecord[]): AnnotationRecord[][] {
  const groups = new Map<number, AnnotationRecord[]>()
  for (const a of rows) {
    const g = groups.get(a.sourceId)
    if (g) g.push(a)
    else groups.set(a.sourceId, [a])
  }
  return [...groups.values()]
}

/** A markdown block quote that survives multi-line text. Arabic is written as is, unescaped. */
function quoteBlock(text: string): string {
  return text
    .split(/\r?\n/)
    .map((l) => `> ${l}`.trimEnd())
    .join('\n')
}

/** Rule 1: grouped by document, quote, note and a source line on separate lines. */
export function annotationsToMarkdown(rows: AnnotationRecord[]): string {
  const out: string[] = ['# Highlights', '']
  for (const group of groupBySource(rows)) {
    const first = group[0]!
    out.push(`## ${first.sourceTitle.trim() || 'Untitled source'}`, '')
    out.push(`Source: ${citationLine(first)}`, '')
    for (const a of group) {
      out.push(quoteBlock(a.text), '')
      if (a.note?.trim()) out.push(`Note: ${a.note.trim()}`, '')
      out.push(
        `Highlight ${a.id}, ${a.createdAt.slice(0, 10)}${a.cardId !== null ? `, card ${a.cardId}` : ''}`,
        '',
      )
    }
  }
  return (
    out
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trimEnd() + '\n'
  )
}

/** One citation line per document, with the number of highlights it backs. */
export function annotationsToCitations(rows: AnnotationRecord[]): string {
  const lines = groupBySource(rows).map(
    (g) => `- ${citationLine(g[0]!)} (${g.length} highlight${g.length === 1 ? '' : 's'})`,
  )
  return lines.join('\n') + (lines.length ? '\n' : '')
}

export function exportAnnotations(
  rows: AnnotationRecord[],
  format: AnnotationExportFormat,
): string {
  if (format === 'csv') return annotationsToCsv(rows)
  if (format === 'citations') return annotationsToCitations(rows)
  return annotationsToMarkdown(rows)
}

export const ANNOTATION_EXPORT_TYPES: Record<
  AnnotationExportFormat,
  { mime: string; ext: string }
> = {
  markdown: { mime: 'text/markdown; charset=utf-8', ext: 'md' },
  csv: { mime: 'text/csv; charset=utf-8', ext: 'csv' },
  citations: { mime: 'text/markdown; charset=utf-8', ext: 'md' },
}
