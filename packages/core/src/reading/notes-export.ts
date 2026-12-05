/**
 * Export notes as text (spec 18/22 ARV-008).
 *
 * A Markdown file grouped by page, each item a quote line with its note below and a page citation. When filters
 * were active the header says so, because a file that silently leaves out half the notes is worse than no file.
 * Ink marks are image references with their page, text that a recognizer produced is marked as recognized, and the
 * file is UTF-8 with no byte order mark. Past a thousand items the work runs in the background.
 */

export const LARGE_EXPORT_ITEMS = 1000

export interface ExportItem {
  id: string
  page: number | null
  quote: string
  note: string | null
  kind: 'highlight' | 'note' | 'ink'
  /** True when the text came from handwriting or image recognition. */
  recognized?: boolean
  /** For an ink mark, the image the file refers to. */
  imageRef?: string
}

export interface ExportOptions {
  title: string
  /** Human labels of the filters that were active, for the header. */
  filters?: string[]
  /** The page label to cite, which the caller owns (PGM-008). */
  pageLabel?: (page: number | null) => string
}

function defaultPageLabel(page: number | null): string {
  return page === null ? 'No page' : `p. ${page}`
}

function groupByPage(items: readonly ExportItem[]): Map<number | null, ExportItem[]> {
  const groups = new Map<number | null, ExportItem[]>()
  for (const item of items) {
    const list = groups.get(item.page)
    if (list === undefined) groups.set(item.page, [item])
    else list.push(item)
  }
  return groups
}

function sortedPages(groups: Map<number | null, ExportItem[]>): (number | null)[] {
  return [...groups.keys()].sort((a, b) => {
    if (a === null) return 1
    if (b === null) return -1
    return a - b
  })
}

function itemLines(item: ExportItem): string[] {
  const quote = item.quote.trim()
  const text = item.recognized === true ? `_Recognized: ${quote}_` : `> ${quote}`
  if (item.kind === 'ink') {
    const lines = [`![ink mark](${item.imageRef ?? ''})`, '']
    if (quote !== '') lines.push(text, '')
    return lines
  }
  const lines = [text, '']
  if (item.note !== null && item.note.trim() !== '') lines.push(item.note.trim(), '')
  return lines
}

export function toMarkdown(items: readonly ExportItem[], opts: ExportOptions): string {
  const label = opts.pageLabel ?? defaultPageLabel
  const lines: string[] = [`# Notes: ${opts.title}`, '']
  const filters = opts.filters ?? []
  if (filters.length > 0) lines.push(`_Filters applied: ${filters.join(', ')}._`, '')
  const groups = groupByPage(items)
  for (const page of sortedPages(groups)) {
    lines.push(`## ${label(page)}`, '')
    for (const item of groups.get(page) ?? []) lines.push(...itemLines(item))
  }
  // UTF-8 with no byte order mark: the file starts with the heading, not with U+FEFF.
  return `${lines.join('\n').trimEnd()}\n`
}

/** Past a thousand items the export runs in the background rather than holding the page. */
export function runsInBackground(count: number): boolean {
  return count > LARGE_EXPORT_ITEMS
}
