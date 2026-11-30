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
