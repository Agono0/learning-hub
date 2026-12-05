/**
 * Library progress (spec 18/30 PRG-001).
 *
 * Each document shows how far the reader got, as a bar and as text, because a bar alone is a guess at a number the
 * reader is entitled to see. Progress is pages read when the document has pages and percent of text when it does
 * not, and the two are never mixed in one sort: a 40 percent PDF and a 40 percent article are the same fraction, but
 * a page count is not a percent and sorting them together would put a 3 page note above a 400 page book. Marking a
 * document finished or unread is one action that sets both the status and the position, since a row that says done
 * at 40 percent is a contradiction someone will eventually have to explain. The bar fills from the leading side, so
 * it fills right to left in Arabic.
 */

export type ProgressKind = 'pages' | 'percent'
export type ProgressSort = 'progress' | 'title' | 'lastOpened'

export interface LibraryRow {
  id: string
  title: string
  /** Pages read, when the document has pages. */
  pagesRead?: number | null
  pageCount?: number | null
  /** Percent of text read, 0 to 100, when the document has no pages. */
  percent?: number | null
  status: string
  lastOpenedAt?: string | null
}

export interface ProgressView {
  kind: ProgressKind
  /** 0 to 100, rounded, and never outside the range. */
  percent: number
  /** The number the text states: pages when the kind is pages, percent otherwise. */
  label: string
  finished: boolean
  /** The bar's fill side, which follows the interface direction. */
  fill: 'start' | 'end'
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(100, Math.max(0, Math.round(value)))
}

/**
 * The row's progress as the panel draws it. `formatNumber` is how the stated number reaches the
 * reader: the panel passes the app formatter, so the label follows `language.numerals` like every
 * other number. It defaults to `String` for callers that only need the shape (sorting, tests).
 */
export function progressView(
  row: LibraryRow,
  direction: 'ltr' | 'rtl' = 'ltr',
  formatNumber: (value: number) => string = String,
): ProgressView {
  const hasPages =
    typeof row.pageCount === 'number' && row.pageCount > 0 && typeof row.pagesRead === 'number'
  const percent = hasPages
    ? clampPercent(((row.pagesRead as number) / (row.pageCount as number)) * 100)
    : clampPercent(row.percent ?? 0)
  const finished = row.status === 'done' || percent >= 100
  return {
    kind: hasPages ? 'pages' : 'percent',
    percent,
    label: hasPages
      ? `${formatNumber(row.pagesRead as number)} / ${formatNumber(row.pageCount as number)}`
      : `${formatNumber(percent)}%`,
    finished,
    fill: direction === 'rtl' ? 'end' : 'start',
  }
}

/** The status text beside the bar; a finished document shows the mark rather than a number. */
export function statusKey(view: ProgressView): string {
  return view.finished ? 'l6.progress.finished' : 'l6.progress.reading'
}

export function sortRows(rows: readonly LibraryRow[], sort: ProgressSort): LibraryRow[] {
  const copy = [...rows]
  if (sort === 'title')
    return copy.sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id))
  if (sort === 'lastOpened') {
    return copy.sort(
      (a, b) =>
        (b.lastOpenedAt ?? '').localeCompare(a.lastOpenedAt ?? '') || a.id.localeCompare(b.id),
    )
  }
  return copy.sort(
    (a, b) => progressView(b).percent - progressView(a).percent || a.id.localeCompare(b.id),
  )
}

/**
 * One action, both fields: marking finished sets the position to 100 and the status to done, marking unread sets
 * both back to zero and queued. A row that says done at 40 percent is a contradiction someone has to explain later.
 */
export function markRow(row: LibraryRow, action: 'finished' | 'unread'): LibraryRow {
  if (action === 'finished') {
    return {
      ...row,
      status: 'done',
      percent: 100,
      pagesRead: row.pageCount ?? row.pagesRead ?? null,
    }
  }
  return { ...row, status: 'queued', percent: 0, pagesRead: 0 }
}
