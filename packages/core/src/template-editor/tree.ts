/** Tree helpers for the navigator and the add-widget flow (VTB-230). Pure, no editor state. */
import type { TemplateDocument } from '../template-doc/schema'
import { getWidget, defaultProps } from '../template-runtime/widgets'
import { addNode, moveNode, CommandError } from './commands'
import type { CommandResult } from './history'

export interface TreeRow {
  id: string
  kind: string
  depth: number
  parentId: string | null
  index: number
  childCount: number
}

/** Depth-first rows of one page, in document order. Cycles and missing children are skipped. */
export function flattenPage(doc: TemplateDocument, pageId?: string): TreeRow[] {
  const page = doc.pages.find((p) => p.id === pageId) ?? doc.pages[0]
  if (!page) return []
  const rows: TreeRow[] = []
  const seen = new Set<string>()
  const walk = (id: string, depth: number, parentId: string | null, index: number) => {
    const n = doc.nodes[id]
    if (!n || seen.has(id)) return
    seen.add(id)
    rows.push({ id, kind: n.kind, depth, parentId, index, childCount: n.children.length })
    n.children.forEach((c, i) => walk(c, depth + 1, id, i))
  }
  walk(page.root, 0, null, 0)
  return rows
}

/** How a node's own text reads, for the navigator search (VTB-230 rule 4). */
function nodeText(node: unknown): string {
  const props = (node as { props?: Record<string, unknown> }).props
  if (!props) return ''
  const parts: string[] = []
  for (const [key, value] of Object.entries(props))
    if (typeof value === 'string' && (key === 'text' || key === 'label' || key === 'title'))
      parts.push(value)
  return parts.join(' ')
}

export interface TreeSearch {
  /** Rows whose label, kind or text content match the query, in document order. */
  matches: string[]
  /** The rows to show: the matches and the ancestors that keep them reachable. */
  visible: string[]
}

/**
 * Search the navigator (VTB-230 rule 4). A row matches on its label, its kind name
 * or its own text content. The result keeps every ancestor of a match, so a deep
 * match is still shown inside its tree. An empty query matches nothing and hides
 * nothing, which the caller reads as "no search running".
 */
export function searchTree(
  doc: TemplateDocument,
  rows: readonly TreeRow[],
  query: string,
): TreeSearch {
  const q = query.normalize('NFC').trim().toLowerCase()
  if (!q) return { matches: [], visible: [] }
  const byId = new Map(rows.map((r) => [r.id, r]))
  const matches: string[] = []
  for (const row of rows) {
    const node = doc.nodes[row.id]
    const label = typeof node?.label === 'string' ? node.label : ''
    const haystack = `${label} ${row.kind} ${nodeText(node)}`.normalize('NFC').toLowerCase()
    if (haystack.includes(q)) matches.push(row.id)
  }
  const visible = new Set<string>()
  for (const id of matches) {
    let cursor: string | null = id
    while (cursor) {
      if (visible.has(cursor)) break
      visible.add(cursor)
      cursor = byId.get(cursor)?.parentId ?? null
    }
  }
  return { matches, visible: rows.filter((r) => visible.has(r.id)).map((r) => r.id) }
}

export function parentIdOf(doc: TemplateDocument, id: string): string | null {
  for (const n of Object.values(doc.nodes)) if (n.children.includes(id)) return n.id
  return null
}

/**
 * Add a widget next to the selection: inside it when it takes children, else right after it.
 * With nothing selected it goes at the end of the page root.
 */
export function addWidgetNear(
  doc: TemplateDocument,
  selectedId: string | null,
  kind: string,
): CommandResult & { id: string } {
  const w = getWidget(kind)
  if (!w) throw new CommandError(`unknown widget ${kind}`)
  const root = doc.pages[0]?.root
  if (!root) throw new CommandError('the template has no page')
  const props = defaultProps(kind)
  const sel = selectedId ? doc.nodes[selectedId] : undefined
  if (!sel) return addNode(doc, { parentId: root, kind, props, lock: 'locked' })
  const selWidget = getWidget(sel.kind)
  if (selWidget?.acceptsChildren !== false)
    return addNode(doc, { parentId: sel.id, kind, props, lock: 'locked' })
  const parent = parentIdOf(doc, sel.id)
  if (!parent) return addNode(doc, { parentId: root, kind, props, lock: 'locked' })
  const at = doc.nodes[parent].children.indexOf(sel.id) + 1
  return addNode(doc, { parentId: parent, kind, props, lock: 'locked', index: at })
}

/** Move a node one place among its siblings. Returns null at either end. */
export function moveSibling(
  doc: TemplateDocument,
  id: string,
  delta: -1 | 1,
): CommandResult | null {
  const parent = parentIdOf(doc, id)
  if (!parent) return null
  const siblings = doc.nodes[parent].children
  const next = siblings.indexOf(id) + delta
  if (next < 0 || next >= siblings.length) return null
  return moveNode(doc, id, parent, next)
}
