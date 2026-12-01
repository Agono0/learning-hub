/**
 * Reading progress export (spec 18/30 PRG-008).
 *
 * The stored progress is a snapshot per source: a whole percent, a free-text status and two dates. There is no
 * session history, so this exports where each source stands and does not pretend to know how it got there. Three
 * rules shape the file. It never selects `content`: the list route returns up to 200 full texts and an export built
 * on it would carry a library in a progress file. It writes what is stored and flags what it does not understand in
 * `status_note` rather than repairing a row, because a row that says done at 40 percent is the reader's data and the
 * export's job is to show it, not fix it. And every cell is quoted by RFC 4180 with a formula guard, so a title that
 * begins with an equals sign cannot run when the file is opened in a spreadsheet.
 */

export const CSV_COLUMNS = [
  'id',
  'title',
  'kind',
  'url',
  'status',
  'status_note',
  'position_percent',
  'priority',
  'words',
  'added_at',
  'last_read_at',
  'highlights_total',
  'highlights_kept',
] as const

export const KNOWN_STATUSES = ['queued', 'reading', 'done'] as const

/** The repo's list function caps at 200, so an export pages at the same size. */
export const PAGE_SIZE = 200

export interface SourceRow {
  id: string
  title: string
  kind: string
  url: string | null
  status: string
  /** Integer percent as stored. */
  position: number
  priority: number
  addedAt: string
  lastReadAt: string | null
  /** Used for the word count only; never written to the file. */
  content: string
}

export interface HighlightCounts {
  total: number
  kept: number
}

export interface ExportRow {
  id: string
  title: string
  kind: string
  url: string
  status: string
  status_note: string
  position_percent: number
  priority: number
  words: number
  added_at: string
  last_read_at: string
  highlights_total: number
  highlights_kept: number
}

/** White space separated words, computed at export time; there is no stored count. */
export function wordCount(content: string): number {
  const trimmed = content.trim()
  return trimmed === '' ? 0 : trimmed.split(/\s+/).length
}

export function exportRows(
  sources: readonly SourceRow[],
  counts: (sourceId: string) => HighlightCounts,
): ExportRow[] {
  return sources.map((source) => {
    const known = (KNOWN_STATUSES as readonly string[]).includes(source.status)
    const highlight = counts(source.id)
    return {
      id: source.id,
      title: source.title,
      kind: source.kind,
      url: source.url ?? '',
      status: source.status,
      status_note: known ? '' : 'unknown status',
      position_percent: source.position,
      priority: source.priority,
      words: wordCount(source.content),
      added_at: source.addedAt,
      last_read_at: source.lastReadAt ?? '',
      highlights_total: highlight.total,
      highlights_kept: highlight.kept,
    }
  })
}

const FORMULA = /^[=+\-@\t\r]/

/** RFC 4180 quoting, plus the formula guard the highlight export already uses. */
export function csvCell(value: string): string {
  const guarded = FORMULA.test(value) ? `'${value}` : value
  return `"${guarded.replace(/"/g, '""')}"`
}

export function toCsv(rows: readonly ExportRow[]): string {
  const lines = [CSV_COLUMNS.join(',')]
  for (const row of rows) {
    lines.push(CSV_COLUMNS.map((column) => csvCell(String(row[column]))).join(','))
  }
  return `${lines.join('\r\n')}\r\n`
}

export function toJson(rows: readonly ExportRow[], exportedAt: string): string {
  return JSON.stringify({ exportedAt, count: rows.length, sources: rows }, null, 2)
}

/** The file name carries the date in the reader's own time zone, not the server's. */
export function fileName(nowIso: string, format: 'csv' | 'json', timeZone: string): string {
  const date = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(nowIso))
  return `reading-progress-${date}.${format}`
}

/** More than one page of sources is cut by priority then id, so two exports of the same library agree. */
export function pageSources(sources: readonly SourceRow[], size = PAGE_SIZE): SourceRow[][] {
  const sorted = [...sources].sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id))
  const pages: SourceRow[][] = []
  for (let i = 0; i < sorted.length; i += size) pages.push(sorted.slice(i, i + size))
  return pages
}
