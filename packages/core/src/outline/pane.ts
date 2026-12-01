/**
 * Contents pane behaviour (spec 18/48 OTL-002).
 *
 * The pane marks where the reader is by words as well as by style, collapses levels and remembers that per
 * document, and exposes the rows as a tree so a keyboard and a screen reader can walk it. The pane sits on the
 * side reading starts from, which mirrors for a right-to-left document.
 */
import type { OutlineEntry } from './build'

export type PaneSide = 'left' | 'right'

/** The pane mirrors the document: right for a left-to-right one, left for a right-to-left one. */
export function outlinePaneSide(direction: 'ltr' | 'rtl'): PaneSide {
  return direction === 'rtl' ? 'left' : 'right'
}

/** The heading the reader is inside: the last one that starts at or before the page on screen. */
export function currentEntryId(
  entries: readonly OutlineEntry[],
  page: number | null,
): string | null {
  if (page === null) return null
  let current: string | null = null
  for (const entry of entries) {
    if (entry.page !== null && entry.page <= page) current = entry.id
  }
  return current
}

export function toggleCollapsed(collapsed: readonly string[], id: string): string[] {
  return collapsed.includes(id) ? collapsed.filter((c) => c !== id) : [...collapsed, id]
}

/** Rows a reader can see: a child of a collapsed entry is hidden with it. */
export function visibleRows(
  entries: readonly OutlineEntry[],
  collapsed: readonly string[],
): OutlineEntry[] {
  const hidden = new Set<string>()
  const out: OutlineEntry[] = []
  for (const entry of entries) {
    if (entry.parentId !== null && hidden.has(entry.parentId)) {
      hidden.add(entry.id)
      continue
    }
    out.push(entry)
    if (collapsed.includes(entry.id)) hidden.add(entry.id)
  }
  return out
}

export interface TreeRow {
  id: string
  role: 'treeitem'
  level: number
  posinset: number
  setsize: number
  expanded?: boolean
}

/** The accessibility properties for each visible row, so the pane is a tree and not a list of links. */
export function treeRows(
  entries: readonly OutlineEntry[],
  collapsed: readonly string[],
): TreeRow[] {
  const rows = visibleRows(entries, collapsed)
  const sizes = new Map<string, number>()
  for (const entry of rows) {
    const key = entry.parentId ?? ''
    sizes.set(key, (sizes.get(key) ?? 0) + 1)
  }
  const seen = new Map<string, number>()
  return rows.map((entry) => {
    const key = entry.parentId ?? ''
    const position = (seen.get(key) ?? 0) + 1
    seen.set(key, position)
    const row: TreeRow = {
      id: entry.id,
      role: 'treeitem',
      level: entry.depth + 1,
      posinset: position,
      setsize: sizes.get(key) ?? 1,
    }
    if (entry.children.length > 0) row.expanded = !collapsed.includes(entry.id)
    return row
  })
}

/** Collapsed levels are remembered per document, so reopening a document opens where the reader left it. */
export function rememberCollapsed(
  byDocument: Readonly<Record<string, readonly string[]>>,
  documentId: string,
  collapsed: readonly string[],
): Record<string, readonly string[]> {
  return { ...byDocument, [documentId]: [...collapsed] }
}

export function collapsedFor(
  byDocument: Readonly<Record<string, readonly string[]>>,
  documentId: string,
): string[] {
  return [...(byDocument[documentId] ?? [])]
}
