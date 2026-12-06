/**
 * A review's comments as one printable page (spec 18/36 CMT-005).
 *
 * The summary groups comments by page so it reads in the order the document does, applies the same
 * status filter the list uses, and writes names only when the review is shared - a private review
 * is one person's notes and the file must not start naming them. Past a thousand comments the
 * summary is built off the page: a printable page that freezes the reader is worse than one that
 * takes a moment.
 */
import type { MarkAuthor } from './reviewers'
import { REVIEW_STATUSES, type ReviewStatus } from './review-status'

export interface SummaryMark {
  id: string
  page: number
  number: number
  quote: string
  status: ReviewStatus
  note: string | null
  author: MarkAuthor | null
}

export interface SummaryItem {
  id: string
  number: number
  quote: string
  status: ReviewStatus
  note: string | null
  authorName: string | null
}

export interface SummaryGroup {
  page: number
  items: SummaryItem[]
}

/** Above this many comments the summary is built in the background rather than during a render. */
export const LARGE_SUMMARY_ITEMS = 1000

export function runsInBackground(count: number): boolean {
  return count > LARGE_SUMMARY_ITEMS
}

export function summaryGroups(
  marks: readonly SummaryMark[],
  opts: { statuses?: readonly ReviewStatus[]; shared: boolean } = { shared: false },
): SummaryGroup[] {
  const allowed = new Set<ReviewStatus>(opts.statuses ?? REVIEW_STATUSES)
  const byPage = new Map<number, SummaryItem[]>()
  for (const mark of marks) {
    if (!allowed.has(mark.status)) continue
    const item: SummaryItem = {
      id: mark.id,
      number: mark.number,
      quote: mark.quote,
      status: mark.status,
      note: mark.note,
      authorName: opts.shared ? (mark.author?.name ?? null) : null,
    }
    const bucket = byPage.get(mark.page)
    if (bucket) bucket.push(item)
    else byPage.set(mark.page, [item])
  }
  return [...byPage.entries()]
    .sort(([a], [b]) => a - b)
    .map(([page, items]) => ({ page, items: items.sort((a, b) => a.number - b.number) }))
}

export function summaryCount(groups: readonly SummaryGroup[]): number {
  return groups.reduce((total, group) => total + group.items.length, 0)
}

export interface MarkdownOptions {
  title: string
  /** Which statuses the file covers, so a filtered file says what it left out. */
  statuses?: readonly ReviewStatus[]
  /** Label for one status, resolved by the caller's translator. */
  label: (status: ReviewStatus) => string
  /** The line the file opens with when the list was filtered. */
  filterNote?: (statuses: readonly ReviewStatus[]) => string
}

/** The printable file: one heading per page, one numbered item per comment. */
export function toMarkdown(groups: readonly SummaryGroup[], opts: MarkdownOptions): string {
  const lines: string[] = [`# ${opts.title}`, '']
  if (opts.statuses && opts.statuses.length > 0 && opts.statuses.length < REVIEW_STATUSES.length) {
    if (opts.filterNote) lines.push(opts.filterNote(opts.statuses), '')
  }
  if (groups.length === 0) return lines.join('\n')
  for (const group of groups) {
    lines.push(`## Page ${group.page}`, '')
    for (const item of group.items) {
      const who = item.authorName ? ` - ${item.authorName}` : ''
      lines.push(`- **${item.number}** [${opts.label(item.status)}] ${item.quote}${who}`)
      if (item.note) lines.push(`  > ${item.note.replace(/\n+/g, ' ')}`)
    }
    lines.push('')
  }
  return lines.join('\n')
}
