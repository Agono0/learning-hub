/**
 * Sorting and filtering the shelf (spec 18.66 SHL-002 and SHL-008 case 1).
 */

export const SORT_KEYS = ['title', 'lastOpened', 'added', 'progress'] as const
export type SortKey = (typeof SORT_KEYS)[number]
export type SortDir = 'asc' | 'desc'

export interface ShelfRow {
  id: string
  title: string
  author: string | null
  courseId: string | null
  type: string
  tags: readonly string[]
  addedAt: number
  lastOpenedAt: number | null
  progress: number
}

/** Rule 4: Arabic titles compare under Arabic collation, Latin under English, Arabic first. */
const AR = new Intl.Collator('ar')
const EN = new Intl.Collator('en', { sensitivity: 'base' })

function scriptBucket(title: string): number {
  return /[\u0600-\u06FF]/.test(title) ? 0 : 1
}

function compareTitle(a: ShelfRow, b: ShelfRow): number {
  const bucket = scriptBucket(a.title) - scriptBucket(b.title)
  if (bucket !== 0) return bucket
  const collator = scriptBucket(a.title) === 0 ? AR : EN
  return collator.compare(a.title, b.title) || a.id.localeCompare(b.id)
}

/**
 * Rule 1 and SHL-008 case 1: never opened documents sort last under last-opened, in title order, rather than
 * being treated as opened at time zero.
 */
export function sortShelf(rows: readonly ShelfRow[], key: SortKey, dir: SortDir): ShelfRow[] {
  const sign = dir === 'asc' ? 1 : -1
  const copy = [...rows]
  if (key === 'title') return copy.sort((a, b) => sign * compareTitle(a, b))
  if (key === 'lastOpened') {
    return copy.sort((a, b) => {
      const aOpened = a.lastOpenedAt !== null
      const bOpened = b.lastOpenedAt !== null
      if (aOpened !== bOpened) return aOpened ? -1 : 1
      if (!aOpened && !bOpened) return compareTitle(a, b)
      return sign * ((a.lastOpenedAt ?? 0) - (b.lastOpenedAt ?? 0))
    })
  }
  if (key === 'added') {
    // SHL-008 case 1: equal timestamps keep a stable order by id.
    return copy.sort((a, b) => sign * (a.addedAt - b.addedAt) || a.id.localeCompare(b.id))
  }
  return copy.sort((a, b) => sign * (a.progress - b.progress) || a.id.localeCompare(b.id))
}

export interface ShelfFilter {
  courseId?: string
  type?: string
  tag?: string
}

/** Rule 2: filters combine; an empty filter keeps everything. */
export function filterShelf(rows: readonly ShelfRow[], filter: ShelfFilter): ShelfRow[] {
  return rows.filter((row) => {
    if (filter.courseId && row.courseId !== filter.courseId) return false
    if (filter.type && row.type !== filter.type) return false
    if (filter.tag && !row.tags.includes(filter.tag)) return false
    return true
  })
}

/** Rule 5: the counts the filter bar shows, per course, over the rows the other filters left. */
export function filterCounts(rows: readonly ShelfRow[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const row of rows) {
    const key = row.courseId ?? 'none'
    out[key] = (out[key] ?? 0) + 1
  }
  return out
}

export interface ShelfPrefs {
  sort: SortKey
  dir: SortDir
  filter: ShelfFilter
}

/** Rule 3: the choice is saved as it was made, and an unknown saved sort falls back to title rather than throwing. */
export function restorePrefs(saved: Partial<ShelfPrefs> | null | undefined): ShelfPrefs {
  const sort = saved?.sort && SORT_KEYS.includes(saved.sort) ? saved.sort : 'title'
  const dir = saved?.dir === 'desc' ? 'desc' : 'asc'
  return { sort, dir, filter: saved?.filter ?? {} }
}
