/**
 * Two versions of a reviewed document (spec 18/36 CMT-006).
 *
 * When a document is replaced by a new version, the comments that were written on the old one have
 * to be accounted for. They are matched by their quote, because the quote is the part of a comment a
 * new version still contains: a comment whose quote is gone from the new text is lost, and a comment
 * whose quote is still there is carried, on the page it was written on or on the page it moved to.
 *
 * Nothing here reads a file or a network: two lists of comments and one list of the new text's
 * quotes are all it takes, so a comparison works offline, on a device, with the document closed.
 */
import type { SummaryMark } from './review-summary'

/** Quotes are compared after whitespace is collapsed, so a reflowed paragraph still matches. */
export function normalizeQuote(quote: string): string {
  return quote.normalize('NFC').replace(/\s+/g, ' ').trim()
}

export type CompareState = 'carried' | 'moved' | 'lost'

export interface CompareRow {
  id: string
  number: number
  quote: string
  wasPage: number
  nowPage: number | null
  state: CompareState
}

export interface CompareReport {
  rows: CompareRow[]
  carried: number
  moved: number
  lost: number
}

export interface NewVersionQuote {
  quote: string
  page: number
}

/**
 * Match every previous comment against the new version's quotes. Each quote in the new version is
 * consumed once, so two identical comments in the old version do not both claim one occurrence.
 */
export function compareVersions(
  previous: readonly SummaryMark[],
  next: readonly NewVersionQuote[],
): CompareReport {
  const pool = new Map<string, number[]>()
  for (const entry of next) {
    const key = normalizeQuote(entry.quote)
    if (!key) continue
    const pages = pool.get(key)
    if (pages) pages.push(entry.page)
    else pool.set(key, [entry.page])
  }
  const rows: CompareRow[] = []
  for (const mark of [...previous].sort((a, b) => a.number - b.number)) {
    const key = normalizeQuote(mark.quote)
    const pages = pool.get(key)
    if (!pages || pages.length === 0) {
      rows.push({
        id: mark.id,
        number: mark.number,
        quote: mark.quote,
        wasPage: mark.page,
        nowPage: null,
        state: 'lost',
      })
      continue
    }
    const nowPage = pages.shift() as number
    rows.push({
      id: mark.id,
      number: mark.number,
      quote: mark.quote,
      wasPage: mark.page,
      nowPage,
      state: nowPage === mark.page ? 'carried' : 'moved',
    })
  }
  const tally = (state: CompareState) => rows.filter((row) => row.state === state).length
  return { rows, carried: tally('carried'), moved: tally('moved'), lost: tally('lost') }
}

/** The report as a file a reviewer can send on, with the lost comments listed first. */
export function compareReportMarkdown(
  report: CompareReport,
  opts: { title: string; label: (state: CompareState) => string },
): string {
  const order: CompareState[] = ['lost', 'moved', 'carried']
  const lines: string[] = [
    `# ${opts.title}`,
    '',
    `- ${opts.label('carried')}: ${report.carried}`,
    `- ${opts.label('moved')}: ${report.moved}`,
    `- ${opts.label('lost')}: ${report.lost}`,
    '',
  ]
  for (const state of order) {
    const rows = report.rows.filter((row) => row.state === state)
    if (rows.length === 0) continue
    lines.push(`## ${opts.label(state)}`, '')
    for (const row of rows) {
      const page = row.nowPage === null ? `${row.wasPage}` : `${row.wasPage} -> ${row.nowPage}`
      lines.push(`- **${row.number}** (${page}) ${row.quote}`)
    }
    lines.push('')
  }
  return lines.join('\n')
}
