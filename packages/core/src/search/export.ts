/**
 * Exporting a set of shared-search results (spec 09 COL-432, formats from COL-051).
 *
 * What is exported is the SET THE SEARCHER IS LOOKING AT, never the workspace: the caller hands the
 * rows it is showing, and this module has no way to ask for more (rule 1). Each kept row carries
 * four fields and nothing else — page title, author, date, snippet (rule 2) — so a file can never
 * leak a body the searcher only had a snippet of.
 *
 * A row the searcher cannot act on (COL-125) is left out, and the count of what was left out is
 * stated in the file's own header (rule 3). The header also names the query and the filters that
 * produced the set (rule 4), because a file that does not say what it is answers the wrong question
 * a week later. Over the cap the export is refused with the count and the cap (rule 5), rather than
 * quietly truncating a result set someone may be citing.
 *
 * The module is pure and synchronous: no database, no clock, no locale beyond the translator the
 * caller passes, so the same input always produces the same bytes and the header lines are testable.
 * `pdf` produces the print-stylesheet HTML that the browser prints (COL-051 rule 4 keeps fonts and
 * direction in that stylesheet); core never embeds a font or writes a PDF container.
 */
import { sanitizeFileName } from '../export/filename'

/** COL-051's four formats. A results export adds no fifth one. */
export const SEARCH_EXPORT_FORMATS = ['markdown', 'json', 'html', 'pdf'] as const
export type SearchExportFormat = (typeof SEARCH_EXPORT_FORMATS)[number]

/** COL-432 rule 5, marked a proposal there: a larger set is refused with its count, not truncated. */
export const MAX_SEARCH_EXPORT_ROWS = 10_000

export interface SearchExportRow {
  title: string
  author: string
  /** The date as the row shows it. The file keeps it verbatim; this module never reformats a date. */
  date: string
  snippet: string
  /** False when the searcher cannot act on the row (COL-125): left out and counted. */
  actionable: boolean
}

/** The subset of a translator this module needs, so it stays free of the i18n runtime. */
export type SearchExportTranslate = (
  key: string,
  params?: Record<string, string | number>,
) => string

export interface SearchExportInput {
  format: SearchExportFormat
  /** The query that produced the set. Required: a set with no query is not a search export. */
  query: string
  /** Named filters, already rendered (`kind:card`, `tag:math`). Order is the caller's. */
  filters: readonly string[]
  rows: readonly SearchExportRow[]
  t: SearchExportTranslate
}

export type SearchExportRefusal =
  | { ok: false; reason: 'bad-format'; messageKey: string }
  | {
      ok: false
      reason: 'too-many'
      messageKey: string
      rowCount: number
      cap: number
    }
  | { ok: false; reason: 'empty'; messageKey: string; leftOutCount: number }

export interface SearchExportFile {
  ok: true
  format: SearchExportFormat
  fileName: string
  mimeType: string
  body: string
  /** Rows written to the file. */
  rowCount: number
  /** Rows the searcher cannot act on, left out of the file and counted in its header. */
  leftOutCount: number
}

export type SearchExportOutcome = SearchExportRefusal | SearchExportFile

const MIME: Record<SearchExportFormat, string> = {
  markdown: 'text/markdown; charset=utf-8',
  json: 'application/json; charset=utf-8',
  html: 'text/html; charset=utf-8',
  pdf: 'text/html; charset=utf-8',
}

const EXTENSION: Record<SearchExportFormat, string> = {
  markdown: 'md',
  json: 'json',
  html: 'html',
  pdf: 'pdf',
}

/** Escapes the five characters that can change HTML structure. Text only, never attributes. */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** One markdown table-free block per row: a heading, the byline, the snippet. */
function markdownBody(
  rows: readonly SearchExportRow[],
  header: readonly string[],
  t: SearchExportTranslate,
): string {
  const parts = [`# ${t('collab.search.export.title')}`, '', ...header, '']
  rows.forEach((row, index) => {
    parts.push(`## ${index + 1}. ${row.title}`)
    parts.push('')
    parts.push(`*${row.author} · ${row.date}*`)
    parts.push('')
    parts.push(row.snippet)
    parts.push('')
  })
  return `${parts.join('\n').trimEnd()}\n`
}

function jsonBody(
  rows: readonly SearchExportRow[],
  input: SearchExportInput,
  leftOutCount: number,
): string {
  return `${JSON.stringify(
    {
      query: input.query,
      filters: [...input.filters],
      rows: rows.map((row) => ({
        title: row.title,
        author: row.author,
        date: row.date,
        snippet: row.snippet,
      })),
      leftOut: leftOutCount,
    },
    null,
    2,
  )}\n`
}

/**
 * HTML and PDF share one document. Every text node is escaped and carries `dir="auto"`, so an
 * Arabic title sits in an English page without being reordered, and the file holds no script and
 * asks for no remote resource (COL-051 rule 3). `pdf` adds the print stylesheet.
 */
function htmlBody(
  rows: readonly SearchExportRow[],
  header: readonly string[],
  t: SearchExportTranslate,
  print: boolean,
): string {
  const style = print
    ? 'body{font:12pt/1.5 system-ui,sans-serif;margin:2cm}h2{page-break-after:avoid}li{page-break-inside:avoid}'
    : 'body{font:14px/1.6 system-ui,sans-serif;margin:2rem}'
  const items = rows
    .map(
      (row) =>
        `<li><h2 dir="auto">${escapeHtml(row.title)}</h2><p><span dir="auto">${escapeHtml(
          row.author,
        )}</span> · <time>${escapeHtml(row.date)}</time></p><p dir="auto">${escapeHtml(
          row.snippet,
        )}</p></li>`,
    )
    .join('')
  const meta = header.map((line) => `<li dir="auto">${escapeHtml(line)}</li>`).join('')
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>${escapeHtml(
    t('collab.search.export.title'),
  )}</title><style>${style}</style></head>
<body data-export="${print ? 'pdf' : 'html'}"><h1>${escapeHtml(
    t('collab.search.export.title'),
  )}</h1><ul>${meta}</ul><ol>${items}</ol></body></html>
`
}

/**
 * Turn the rows the searcher is looking at into a file, or refuse with a reason and a message key.
 *
 * Order of checks: the format first (an unknown one is a caller bug, answered as a 400), then the
 * cap on the set as shown, then emptiness after the unactionable rows are removed — so a set where
 * everything was left out says so with its left-out count instead of producing an empty file.
 */
export function exportSearchResults(input: SearchExportInput): SearchExportOutcome {
  const { format, t } = input
  if (!(SEARCH_EXPORT_FORMATS as readonly string[]).includes(format)) {
    return { ok: false, reason: 'bad-format', messageKey: 'collab.search.export.bad-format' }
  }
  if (input.rows.length > MAX_SEARCH_EXPORT_ROWS) {
    return {
      ok: false,
      reason: 'too-many',
      messageKey: 'collab.search.export.too-many',
      rowCount: input.rows.length,
      cap: MAX_SEARCH_EXPORT_ROWS,
    }
  }

  const kept = input.rows.filter((row) => row.actionable)
  const leftOutCount = input.rows.length - kept.length
  if (kept.length === 0) {
    return {
      ok: false,
      reason: 'empty',
      messageKey: 'collab.search.export.empty',
      leftOutCount,
    }
  }

  // The header every format carries: what was searched, under which filters, and what was left out.
  const header: string[] = [
    t('collab.search.export.query', { query: input.query }),
    input.filters.length > 0
      ? t('collab.search.export.filters', { filters: input.filters.join(', ') })
      : t('collab.search.export.no-filters'),
    t('collab.search.export.rows', { count: kept.length }),
  ]
  if (leftOutCount > 0) {
    header.push(t('collab.search.export.left-out', { count: leftOutCount }))
  }

  const body =
    format === 'markdown'
      ? markdownBody(kept, header, t)
      : format === 'json'
        ? jsonBody(kept, input, leftOutCount)
        : htmlBody(kept, header, t, format === 'pdf')

  const base = sanitizeFileName(`search ${input.query}`, {
    extension: EXTENSION[format],
    fallbackBase: 'search results',
  })

  return {
    ok: true,
    format,
    fileName: base.name,
    mimeType: MIME[format],
    body,
    rowCount: kept.length,
    leftOutCount,
  }
}
