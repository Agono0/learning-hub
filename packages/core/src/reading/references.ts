/**
 * Reference list from a notebook (spec 18/24 CIT-003).
 *
 * Only sources actually cited are listed, merged by document so a book cited twelve times appears once, and ordered
 * alphabetically by author text. Arabic and Latin sources sort in separate groups, because one collation order over
 * both would put them in an order neither language's reader expects; the rule is stated in the exported file. A
 * source whose metadata is incomplete is listed and flagged rather than dropped or padded, and the list is built
 * when asked for, never silently updated under the reader.
 */
import { formatCitation, type CiteFormat, type CiteMetadata } from './cite'

export interface CitedSource {
  documentId: string
  meta: CiteMetadata
  /** The page of the first citation, labeled by the caller. */
  pageLabel: string | null
}

export interface ReferenceRow {
  documentId: string
  text: string
  /** True when the citation is missing something a reader would expect. */
  missing: boolean
  group: 'arabic' | 'latin'
}

function isArabic(text: string): boolean {
  return /[\u0600-\u06ff]/.test(text)
}

/** Merge by document id, keeping the first page label seen. */
export function citedSources(citations: readonly CitedSource[]): CitedSource[] {
  const seen = new Map<string, CitedSource>()
  for (const citation of citations) {
    if (!seen.has(citation.documentId)) seen.set(citation.documentId, citation)
  }
  return [...seen.values()]
}

export function referenceRows(
  citations: readonly CitedSource[],
  format: CiteFormat,
): ReferenceRow[] {
  const rows = citedSources(citations).map((source) => {
    const text = formatCitation(source.meta, { format, pageLabel: source.pageLabel })
    const author = source.meta.author === null || source.meta.author.trim() === ''
    const title = source.meta.title === null || source.meta.title.trim() === ''
    const key = `${source.meta.author ?? ''}${source.meta.title ?? ''}`
    return {
      documentId: source.documentId,
      text,
      missing: author || title,
      group: (isArabic(key) ? 'arabic' : 'latin') as 'arabic' | 'latin',
      sort: (source.meta.author ?? text).toLowerCase(),
    }
  })
  rows.sort((a, b) => {
    if (a.group !== b.group) return a.group === 'arabic' ? 1 : -1
    return a.sort.localeCompare(b.sort) || a.documentId.localeCompare(b.documentId)
  })
  return rows.map(({ sort: _sort, ...row }) => row)
}

export function referencesMarkdown(
  citations: readonly CitedSource[],
  format: CiteFormat,
  opts: { title?: string } = {},
): string {
  const rows = referenceRows(citations, format)
  const heading = opts.title === undefined ? '# References' : `# References: ${opts.title}`
  const lines = [heading, '']
  if (rows.length === 0) {
    lines.push('_Nothing cited yet._')
    return `${lines.join('\n')}\n`
  }
  for (const row of rows) {
    lines.push(`- ${row.text}${row.missing ? ' _(metadata incomplete)_' : ''}`)
  }
  if (rows.some((r) => r.group === 'arabic')) {
    lines.push('', '_Arabic and Latin sources are listed in separate groups._')
  }
  return `${lines.join('\n')}\n`
}
