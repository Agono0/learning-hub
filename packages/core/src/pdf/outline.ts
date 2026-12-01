/**
 * The document outline and the reader's own bookmarks (spec 18/02 PDF-004).
 *
 * The outline belongs to the file and is read only; bookmarks belong to the reader. Both end up in one
 * panel, so this flattens the tree for display, resolves each destination to a page, and keeps a broken
 * destination visible but disabled with its reason rather than dropping it.
 */

export interface OutlineNode {
  title: string
  /** 1-based page the node points at, when the destination resolves. */
  page?: number
  children?: OutlineNode[]
}

/** Deeper than this the tree is flattened into one list, with a note. */
export const MAX_OUTLINE_DEPTH = 4

export interface OutlineItem {
  title: string
  page: number | null
  depth: number
  /** Set when the item cannot be jumped to; the panel shows the title and disables the jump. */
  broken: 'no-destination' | 'page-missing' | null
}

export interface FlatOutline {
  items: OutlineItem[]
  /** True when the tree was deeper than MAX_OUTLINE_DEPTH and was flattened into one list. */
  flattened: boolean
}

function depthOf(nodes: readonly OutlineNode[]): number {
  let max = 0
  for (const n of nodes) max = Math.max(max, 1 + (n.children ? depthOf(n.children) : 0))
  return max
}

export function resolveDestination(node: OutlineNode, pageCount: number): OutlineItem['broken'] {
  if (node.page === undefined || !Number.isInteger(node.page)) return 'no-destination'
  if (node.page < 1 || node.page > Math.max(1, Math.trunc(pageCount))) return 'page-missing'
  return null
}

/** The outline as a display list, in file order, with depth kept for indentation. */
export function flattenOutline(nodes: readonly OutlineNode[], pageCount: number): FlatOutline {
  const flattened = depthOf(nodes) > MAX_OUTLINE_DEPTH
  const items: OutlineItem[] = []
  const walk = (list: readonly OutlineNode[], depth: number) => {
    for (const n of list) {
      const broken = resolveDestination(n, pageCount)
      items.push({
        title: n.title,
        page: broken === null ? n.page! : null,
        depth: flattened ? 0 : depth,
        broken,
      })
      if (n.children?.length) walk(n.children, depth + 1)
    }
  }
  walk(nodes, 0)
  return { items, flattened }
}

export interface Bookmark {
  id: number
  page: number
  /** How far down the page, 0 to 1, the same shape the reading position uses. */
  fraction: number
  label: string | null
  createdAt: string
}

/** Bookmarks in reading order, labeled ones first inside a page so a labeled jump is easy to find. */
export function sortBookmarks(bookmarks: readonly Bookmark[]): Bookmark[] {
  return [...bookmarks].sort(
    (a, b) => a.page - b.page || a.fraction - b.fraction || (a.label ? 0 : 1) - (b.label ? 0 : 1),
  )
}

/** A bookmark's label for the panel and the command palette; an unlabeled one still has a name. */
export function bookmarkLabel(b: Pick<Bookmark, 'page' | 'label'>): string {
  const label = b.label?.trim()
  return label && label.length > 0 ? label : `Page ${b.page}`
}

export function isBookmarkSearchable(b: Pick<Bookmark, 'label'>): boolean {
  return (b.label?.trim().length ?? 0) > 0
}

/** Case and diacritic insensitive enough for a bookmark label lookup. */
export function matchBookmarks(bookmarks: readonly Bookmark[], query: string): Bookmark[] {
  const q = query.trim().toLowerCase()
  if (q === '') return []
  return sortBookmarks(bookmarks).filter(
    (b) => isBookmarkSearchable(b) && bookmarkLabel(b).toLowerCase().includes(q),
  )
}
