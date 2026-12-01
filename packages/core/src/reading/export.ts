/**
 * Exporting a document with its annotations (spec 18/07 RAX-007).
 *
 * One markdown file per source: the title, a citation line naming where it came from, the export date, and
 * every annotation in reading order with its page and note. A source with no annotations still exports, so
 * the file is always a complete record of what was read rather than a partial one. The wording follows the
 * document's language, which is why the labels are passed in rather than baked in English.
 */

export interface ExportAnnotation {
  quote: string
  note?: string | null
  /** 1-based page or chapter the annotation sits on, when the reader knows it. */
  page?: number | null
  /** Chapter or heading label, when the source has one. */
  section?: string | null
}

export interface ExportLabels {
  annotations: string
  noAnnotations: string
  exportedOn: string
  source: string
  page: string
  note: string
  /** Said beside an annotation whose quote is no longer in the text (RAX-007 rule 4). */
  detached: string
}

export const EXPORT_LABELS_EN: ExportLabels = {
  annotations: 'Annotations',
  noAnnotations: 'No annotations.',
  exportedOn: 'Exported',
  source: 'Source',
  page: 'page',
  note: 'Note',
  detached: 'detached',
}

export const EXPORT_LABELS_AR: ExportLabels = {
  annotations: 'التعليقات',
  noAnnotations: 'لا تعليقات.',
  exportedOn: 'تاريخ التصدير',
  source: 'المصدر',
  page: 'صفحة',
  note: 'ملاحظة',
  detached: 'منفصل عن النص',
}

export interface ExportDocumentInput {
  title: string
  author?: string | null
  url?: string | null
  /** ISO date (YYYY-MM-DD) the export was made. */
  exportDate: string
  annotations: readonly ExportAnnotation[]
  labels?: ExportLabels
}

/** The citation line: who wrote it and where it came from, with the export date beside it. */
export function citationLine(input: ExportDocumentInput, labels: ExportLabels): string {
  const parts: string[] = []
  if (input.author?.trim()) parts.push(input.author.trim())
  if (input.url?.trim()) parts.push(input.url.trim())
  parts.push(`${labels.exportedOn} ${input.exportDate}`)
  return parts.join(' · ')
}

/** The whole export as markdown. */
export function exportDocumentMarkdown(input: ExportDocumentInput): string {
  const labels = input.labels ?? EXPORT_LABELS_EN
  const lines: string[] = [`# ${input.title.trim()}`, '', `_${citationLine(input, labels)}_`, '']
  lines.push(`## ${labels.annotations}`, '')
  if (input.annotations.length === 0) {
    lines.push(labels.noAnnotations, '')
  } else {
    for (const annotation of input.annotations) {
      const where: string[] = []
      if (annotation.section?.trim()) where.push(annotation.section.trim())
      if (typeof annotation.page === 'number' && annotation.page > 0) {
        where.push(`${labels.page} ${annotation.page}`)
      }
      const suffix = where.length > 0 ? ` — ${where.join(', ')}` : ''
      lines.push(`- “${annotation.quote.trim()}”${suffix}`)
      if (annotation.note?.trim()) {
        lines.push(`  - ${labels.note}: ${annotation.note.trim()}`)
      }
    }
    lines.push('')
  }
  return lines.join('\n')
}

/** A stable file name for the export, without characters a filesystem or a URL would argue about. */
export function exportFileName(title: string): string {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
  return `${slug === '' ? 'reading' : slug}.md`
}
