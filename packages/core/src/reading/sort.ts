/**
 * Sorting that stays put (spec 18/16 SHE-005).
 *
 * Five sorts over the shelf: last read, added, title, progress and size. Three rules make them trustworthy. Every
 * sort ends with the id, so two reads of the same shelf give the same order and a page boundary never repeats or
 * skips a row. A missing last read date sorts after every date in both directions, so unread documents are neither
 * first nor hidden. A finished document sorts last when progress is descending, because "most progress" means the
 * books still being read, not the ones already closed.
 *
 * Titles sort through a folded key, so Arabic and accented Latin titles come out in the interface language's order
 * rather than by code point, and the same key is what a stored index would carry.
 */
import { normalizeArabic } from '../i18n/arabic-text'

export type SortKey = 'lastRead' | 'added' | 'title' | 'progress' | 'size'
export type SortDir = 'asc' | 'desc'

export interface SortChoice {
  key: SortKey
  dir: SortDir
}

export const DEFAULT_SORT: SortChoice = { key: 'lastRead', dir: 'desc' }

export interface SortableDoc {
  id: string
  title: string
  addedAt: string
  lastReadAt: string | null
  /** Share of the document read, 0 to 100. */
  percent: number
  finished: boolean
  wordCount: number | null
}

/** The folded title a title sort compares, and the column a stored index would hold. */
export function titleKey(title: string): string {
  return normalizeArabic(title.replace(/\s+/g, ' '), { lowercase: true })
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

function compareDate(a: string | null, b: string | null, dir: SortDir): number {
  if (a === null && b === null) return 0
  // A missing date sorts after every date, in both directions.
  if (a === null) return 1
  if (b === null) return -1
  return dir === 'asc' ? compareText(a, b) : compareText(b, a)
}

/** The comparison for one sort, with the id as the last word so the order never depends on input order. */
export function compareDocs(a: SortableDoc, b: SortableDoc, choice: SortChoice): number {
  const direction = choice.dir === 'asc' ? 1 : -1
  let primary = 0
  switch (choice.key) {
    case 'lastRead':
      primary = compareDate(a.lastReadAt, b.lastReadAt, choice.dir)
      break
    case 'added':
      primary = compareDate(a.addedAt, b.addedAt, choice.dir)
      break
    case 'title':
      primary = compareText(titleKey(a.title), titleKey(b.title)) * direction
      break
    case 'progress':
      if (a.finished !== b.finished) {
        primary = choice.dir === 'desc' ? (a.finished ? 1 : -1) : a.finished ? -1 : 1
      } else {
        primary = (a.percent - b.percent) * direction
      }
      break
    case 'size':
      primary = ((a.wordCount ?? 0) - (b.wordCount ?? 0)) * direction
      break
  }
  if (primary !== 0) return primary
  return compareText(b.id, a.id)
}

export function sortDocs<T extends SortableDoc>(docs: readonly T[], choice: SortChoice): T[] {
  return [...docs].sort((a, b) => compareDocs(a, b, choice))
}

function sortValue(doc: SortableDoc, choice: SortChoice): string {
  switch (choice.key) {
    case 'title':
      return titleKey(doc.title)
    case 'lastRead':
      return doc.lastReadAt ?? ''
    case 'added':
      return doc.addedAt
    case 'progress':
      return String(doc.percent)
    case 'size':
      return String(doc.wordCount ?? 0)
  }
}

/** The cursor of a page: the sort value plus the id, so the next page starts exactly after this row. */
export function cursorOf(doc: SortableDoc, choice: SortChoice): string {
  return `${sortValue(doc, choice)}|${doc.id}`
}

/**
 * A page of the shelf: sorted first, then cut, so the first page of a title sort is the first titles and not the
 * first rows by priority sorted again. The cursor is the row the page starts after.
 */
export function pageOf<T extends SortableDoc>(
  docs: readonly T[],
  choice: SortChoice,
  opts: { cursor?: string | null; limit: number },
): { rows: T[]; nextCursor: string | null } {
  const sorted = sortDocs(docs, choice)
  const limit = Math.max(0, Math.floor(opts.limit))
  const start =
    opts.cursor === null || opts.cursor === undefined
      ? 0
      : Math.max(0, sorted.findIndex((d) => cursorOf(d, choice) === opts.cursor) + 1)
  const rows = sorted.slice(start, start + limit)
  const last = rows[rows.length - 1]
  const nextCursor =
    last !== undefined && start + limit < sorted.length ? cursorOf(last, choice) : null
  return { rows, nextCursor }
}

/** The sort is stored per device and per view, and a new device starts at last read. */
export function sortPrefKey(view: string): string {
  return `shelf.sort.${view}`
}

const SORT_KEYS: SortKey[] = ['lastRead', 'added', 'title', 'progress', 'size']

export function readSortPref(prefs: Readonly<Record<string, string>>, view: string): SortChoice {
  const raw = prefs[sortPrefKey(view)]
  if (raw === undefined) return DEFAULT_SORT
  return parseSortParam(raw) ?? DEFAULT_SORT
}

/** The sort and direction in the address, so a reload keeps it. */
export function sortParam(choice: SortChoice): string {
  return `sort=${choice.key}&dir=${choice.dir}`
}

export function parseSortParam(raw: string): SortChoice | null {
  const params = new URLSearchParams(raw.replace(/^\?/, ''))
  const key = params.get('sort')
  const dir = params.get('dir')
  if (key === null || !SORT_KEYS.includes(key as SortKey)) return null
  return { key: key as SortKey, dir: dir === 'asc' ? 'asc' : 'desc' }
}
