/**
 * Tag list ordering, filtering and cleanup flags (spec PGS-360).
 * Counts come from the index; this module only sorts and filters them.
 */
import { tagNameKey } from './tag-names'

export interface TagRow {
  name: string
  pages: number
  items: number
  /** Epoch ms of the last page save that used the tag, 0 when never. */
  lastUsedAt: number
}

export type TagSort = 'name' | 'count' | 'last-used'

/** Total uses shown as the count (pages plus other items). */
export function tagTotal(r: TagRow): number {
  return r.pages + r.items
}

function compareCodePoints(a: string, b: string): number {
  const x = Array.from(a)
  const y = Array.from(b)
  const n = Math.min(x.length, y.length)
  for (let i = 0; i < n; i++) {
    const d = x[i]!.codePointAt(0)! - y[i]!.codePointAt(0)!
    if (d !== 0) return d
  }
  return x.length - y.length
}

/** Sort rows. Name is code point order after case folding (rule 2); ties fall back to name. */
export function sortTags<T extends TagRow>(rows: readonly T[], by: TagSort = 'name'): T[] {
  const byName = (a: TagRow, b: TagRow) => compareCodePoints(tagNameKey(a.name), tagNameKey(b.name))
  const out: T[] = [...rows]
  if (by === 'name') return out.sort(byName)
  if (by === 'count') return out.sort((a, b) => tagTotal(b) - tagTotal(a) || byName(a, b))
  return out.sort((a, b) => b.lastUsedAt - a.lastUsedAt || byName(a, b))
}

/** Filter: names that start with the text first, then names that contain it (rule 3). */
export function filterTags<T extends TagRow>(rows: readonly T[], text: string): T[] {
  const q = tagNameKey(text.trim())
  if (q.length === 0) return [...rows]
  const starts: T[] = []
  const contains: T[] = []
  for (const r of rows) {
    const k = tagNameKey(r.name)
    if (k.startsWith(q)) starts.push(r)
    else if (k.includes(q)) contains.push(r)
  }
  return [...starts, ...contains]
}

/** A tag with no uses is dimmed and offered for cleanup (rule 5). */
export function isCleanupCandidate(r: TagRow): boolean {
  return tagTotal(r) === 0
}

/** Rows above this count are virtualized (rule 7). */
export const TAG_LIST_VIRTUALIZE_ABOVE = 200

export function shouldVirtualizeTagList(rowCount: number): boolean {
  return rowCount > TAG_LIST_VIRTUALIZE_ABOVE
}

/** Edit rights see the manager actions; everyone else is read only (rule 8). */
export function tagListMode(canEdit: boolean): 'manage' | 'read-only' {
  return canEdit ? 'manage' : 'read-only'
}

/** Counts shown to a viewer exclude pages they cannot read (rule 4 of the count rules). */
export function visibleTagRow(
  row: TagRow,
  pageIds: readonly string[],
  canRead: (pageId: string) => boolean,
  items = row.items,
): TagRow {
  return { ...row, pages: pageIds.filter(canRead).length, items }
}
